import type { Reason } from "../onboarding/use-pledge-wizard";

/**
 * Steve's recommendation, the plan he proposes after the apps (owner, 21 Nov
 * 2026: "the agent makes a recommendation"). Plain rules from what the user
 * told him: when the phone gets them (the coach's first question) and what
 * the time is for (the purpose step). No model, no network.
 */
export type Recommendation = {
  /** Daily minutes on the chosen apps. */
  limit: number;
  /** One of DURATION_OPTIONS. */
  days: number;
  /** What Steve says, casual, ending on a question. */
  line: string;
};

const lower = (s?: string) => (s ?? "").toLowerCase();

export function recommend(when: string | undefined, reasons: Reason[]): Recommendation {
  const w = lower(when);
  const has = (r: Reason) => reasons.includes(r);

  // Work and study need the phone a little; nights and mornings don't.
  const busy = /work|study/.test(w) || has("Focus");
  const limit = busy ? 45 : 30;
  // Two weeks: long enough to feel it, short enough to say yes to.
  const days = 15;

  let why: string;
  if (/bed|sleep|night/.test(w) || has("Sleep")) why = "Let's give your nights back to sleep.";
  else if (/friend|people/.test(w) || has("People")) why = "More of you for the people around you.";
  else if (busy) why = "Let's get your focus back where it belongs.";
  else if (/wake|morning/.test(w)) why = "Let's give you your mornings back.";
  else why = "More time actually being here.";

  return { limit, days, line: `${why} Here's what I'd do: ${limit} minutes a day on these, for ${days} days. Sound fair?` };
}

/**
 * What Steve says back before his next question (owner, 23 Nov 2026: "the
 * rest of the onboarding conversational"). To the coach's first question:
 */
export function reactToWhen(when: string | undefined): string | undefined {
  const w = lower(when);
  if (!w) return undefined;
  if (/bed|sleep|night/.test(w)) return "In bed. That one gets almost everyone.";
  if (/work/.test(w)) return "At work. That's where it costs you the most.";
  if (/stud/.test(w)) return "Studying. Tough one to fight alone.";
  if (/wake|morning/.test(w)) return "First thing in the morning. That sets the tone for the whole day.";
  if (/friend|people/.test(w)) return "With friends. That's the one people regret most.";
  return "Got it. Thanks for being honest.";
}

/** To what the time is for. */
export function reactToReasons(reasons: Reason[]): string {
  if (reasons.length === 0) return "That's okay, we'll figure it out together.";
  if (reasons.length > 1) return "Good. That's worth protecting.";
  const r = reasons[0];
  if (r === "Sleep") return "Sleep. Good call, everything gets easier with it.";
  if (r === "People") return "People. That's what it's really for.";
  if (r === "Focus") return "Focus. Let's get it back.";
  return "Being here. That's the whole point.";
}
