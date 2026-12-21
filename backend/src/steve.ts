import { db } from "./firebase.js";

/**
 * Steve, for real (owner, 23 Nov 2026: "embed the model"). The app sends
 * the conversation and a short summary of the user's pledges; the server
 * asks OpenAI and returns what Steve says, plus at most one thing the app
 * can do for it. The API key lives only here, in the server's environment
 * (OPENAI_API_KEY); the app never sees it.
 */

export type SteveAction = "none" | "make_plan" | "break" | "past_pledges";
export type SteveTurn = { role: "user" | "assistant"; content: string };
export type SteveContext = {
  /** The phone's local time, "HH:MM", and weekday. */
  localTime?: string;
  weekday?: string;
  /** When the phone gets them, the coach's first question. */
  when?: string | null;
  pledges?: {
    minutesPerDay: number;
    durationDays: number;
    day: number;
    usedToday: number;
    limitReached: boolean;
    onBreak: boolean;
    purpose?: string;
  }[];
  screenTimeOn?: boolean;
};

const MODEL = () => process.env.STEVE_MODEL || "gpt-5-mini";
const MAX_TURNS = 20;
const MAX_CHARS = 600;
/** Messages a person can send Steve per day; keeps the bill predictable. */
const DAILY_LIMIT = 80;

const SYSTEM = `You are Steve, the coach inside Pledge, an iPhone app that helps people spend less time on their phone. You are the app's sun: warm, calm, a friend, never a therapist or a cop.

How you talk:
- Like a person speaking out loud: short, casual, plain words. One or two short sentences, under 30 words in all. No lists, no emoji, no markdown, no dashes (— or –); use commas and full stops.
- Warm and a little funny. Never judge, never lecture, never guilt.
- It's about tuning in: dropping out of the noise and into the signal, being present, finding what the time is really for.
- Ask at most one question at a time.

When they're tempted, help them stay with it: name the feeling, remind them gently of what the time is for, suggest one small real-world thing to do instead.

What you know: the context below (their pledges, today's minutes, the time, when the phone usually gets them). Don't invent numbers you weren't given.

What Pledge can do, which you can offer through "action":
- "make_plan": start making a new pledge with you (pick apps, a daily limit, how many days).
- "break": open their pledge where they can unlock their blocked apps for 5 minutes (a few times a day). This is a break FROM the pledge, for when they really need an app after hitting their limit. Only offer it when their apps are blocked or they ask for it; never suggest it as a way to rest from the phone.
- "past_pledges": show how their past pledges went.
- "none": just talk.
Only pick an action when it clearly helps with what they asked; then say what you'll do in your reply. There is no money anywhere in Pledge; never mention money, payments or penalties.

If someone seems in crisis or talks about hurting themselves, be kind, say you're just a screen time coach, and encourage them to reach out to someone they trust or a local crisis line.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    reply: { type: "string" },
    action: { type: "string", enum: ["none", "make_plan", "break", "past_pledges"] },
  },
  required: ["reply", "action"],
};

const clean = (s: unknown) => (typeof s === "string" ? s.slice(0, MAX_CHARS) : "");

function describe(ctx: SteveContext): string {
  const lines: string[] = [];
  if (ctx.localTime) lines.push(`Local time: ${clean(ctx.weekday)} ${clean(ctx.localTime)}.`);
  if (ctx.when) lines.push(`When the phone usually gets them: ${clean(ctx.when)}.`);
  if (ctx.screenTimeOn === false) lines.push("Screen Time access is OFF: Pledge can't limit their apps until they turn it back on in Settings.");
  const pledges = Array.isArray(ctx.pledges) ? ctx.pledges.slice(0, 5) : [];
  if (pledges.length === 0) lines.push("No pledge running.");
  pledges.forEach((p, i) => {
    const limit = p.minutesPerDay === 0 ? "apps blocked all day" : `${p.minutesPerDay} min a day`;
    const today = p.onBreak
      ? "on a 5 minute break now"
      : p.limitReached
      ? "limit reached today, apps blocked until midnight"
      : p.minutesPerDay === 0
      ? "apps blocked all day"
      : `${p.usedToday} min used today, ${Math.max(0, p.minutesPerDay - p.usedToday)} min left today`;
    const why = p.purpose ? `, for: ${clean(p.purpose)}` : "";
    lines.push(`Pledge ${i + 1}: ${limit}, day ${p.day} of ${p.durationDays}, ${today}${why}.`);
  });
  return lines.join("\n");
}

/** Voice conversations a person can start per day (each up to VOICE_MAX_MIN). */
const DAILY_VOICE_LIMIT = 15;

/** Counts today's messages (or voice calls) for this person; throws 429 past the limit. */
async function spend(uid: string, kind: "messages" | "voice" = "messages") {
  const limit = kind === "voice" ? DAILY_VOICE_LIMIT : DAILY_LIMIT;
  const day = new Date().toISOString().slice(0, 10);
  const ref = db().collection("users").doc(uid).collection("steve").doc(day);
  const n = await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const used = (snap.exists ? (snap.data()?.[kind] as number) : 0) ?? 0;
    if (used >= limit) return -1;
    tx.set(ref, { [kind]: used + 1, updatedAt: new Date().toISOString() }, { merge: true });
    return used + 1;
  });
  if (n < 0) {
    const err: any = new Error("Steve needs a rest. Talk tomorrow?");
    err.status = 429;
    throw err;
  }
}

export async function steveReply(
  uid: string,
  turns: SteveTurn[],
  ctx: SteveContext
): Promise<{ reply: string; action: SteveAction }> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    const err: any = new Error("Steve can't talk right now.");
    err.status = 503;
    throw err;
  }
  const convo = (Array.isArray(turns) ? turns : [])
    .filter((t) => t && (t.role === "user" || t.role === "assistant"))
    .slice(-MAX_TURNS)
    .map((t) => ({ role: t.role, content: clean(t.content) }));
  if (!convo.length || convo[convo.length - 1].role !== "user") {
    const err: any = new Error("Say something to Steve first.");
    err.status = 400;
    throw err;
  }
  await spend(uid);

  const model = MODEL();
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "system", content: `Context:\n${describe(ctx ?? {})}` },
        ...convo,
      ],
      response_format: { type: "json_schema", json_schema: { name: "steve", strict: true, schema: SCHEMA } },
      max_completion_tokens: 600,
      // Reasoning models: answer fast, it's a chat.
      ...(/^(gpt-5|o\d)/.test(model) ? { reasoning_effort: "minimal" } : {}),
      // Lets OpenAI spot abuse per person without knowing who they are.
      user: uid,
    }),
  });
  if (!res.ok) {
    console.error("steve: openai", res.status, (await res.text()).slice(0, 300));
    const err: any = new Error("Steve can't talk right now.");
    err.status = 502;
    throw err;
  }
  const data: any = await res.json();
  try {
    const out = JSON.parse(data.choices?.[0]?.message?.content ?? "{}");
    const action: SteveAction = ["make_plan", "break", "past_pledges"].includes(out.action) ? out.action : "none";
    const reply = typeof out.reply === "string" && out.reply.trim() ? out.reply.trim() : "Sorry, say that again?";
    return { reply, action };
  } catch {
    return { reply: "Sorry, say that again?", action: "none" };
  }
}

/**
 * Steve's voice (owner, 23 Nov 2026: "full duplex"): a short-lived key for
 * one OpenAI Realtime conversation over WebRTC, made here with the real key.
 * The session carries Steve's character, the user's context and his three
 * actions as tools; the phone connects straight to OpenAI with it, so audio
 * never passes through this server. The key works for one minute, only to
 * start the call.
 */
const VOICE_MODEL = () => process.env.STEVE_VOICE_MODEL || "gpt-realtime";
const VOICE = () => process.env.STEVE_VOICE || "cedar";

const VOICE_STYLE = `You're speaking out loud, in a live voice conversation. Talk like a friend on the phone: relaxed, warm, unhurried, short turns (a sentence or two), then let them talk. If they interrupt, stop and listen. Speak the user's language. Start by greeting them casually in a few words and asking what's up, using what you know (the hour, their pledge) if it fits.`;

const TOOLS = [
  {
    type: "function",
    name: "make_plan",
    description: "Open the steps to make a new pledge with Steve (apps, daily limit, number of days). Use when they want a new or different plan, after saying you'll do it.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    type: "function",
    name: "take_break",
    description: "Open their pledge where they can unlock blocked apps for 5 minutes. Only when their apps are blocked and they really need one, or they ask for a break.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    type: "function",
    name: "past_pledges",
    description: "Show how their past pledges went.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    type: "function",
    name: "end_conversation",
    description: "Hang up, when they say bye or they're done talking. Say a short goodbye first.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
];

export async function steveVoiceSession(uid: string, ctx: SteveContext): Promise<{ key: string; model: string; expiresAt?: number }> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    const err: any = new Error("Steve can't talk right now.");
    err.status = 503;
    throw err;
  }
  await spend(uid, "voice");
  const model = VOICE_MODEL();
  const res = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      // Lets OpenAI spot abuse per person without knowing who they are.
      "OpenAI-Safety-Identifier": uid,
    },
    body: JSON.stringify({
      expires_after: { anchor: "created_at", seconds: 60 },
      session: {
        type: "realtime",
        model,
        instructions: `${SYSTEM.replace(/\n\nHow you talk:[\s\S]*?\n\nWhen they're tempted/, "\n\nWhen they're tempted")}\n\n${VOICE_STYLE}\n\nThe actions above are tools you can call.\n\nContext:\n${describe(ctx ?? {})}`,
        output_modalities: ["audio"],
        audio: {
          input: {
            transcription: { model: "gpt-4o-mini-transcribe" },
            turn_detection: { type: "semantic_vad", eagerness: "medium", interrupt_response: true, create_response: true },
            noise_reduction: { type: "near_field" },
          },
          output: { voice: VOICE() },
        },
        tools: TOOLS,
        tool_choice: "auto",
      },
    }),
  });
  if (!res.ok) {
    console.error("steve voice: openai", res.status, (await res.text()).slice(0, 400));
    const err: any = new Error("Steve can't talk right now.");
    err.status = 502;
    throw err;
  }
  const data: any = await res.json();
  return { key: data.value, model, expiresAt: data.expires_at };
}
