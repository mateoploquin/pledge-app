import { Hono } from "hono";
import { cors } from "hono/cors";
import { createHash } from "node:crypto";
import { logger } from "hono/logger";
import type { DecodedIdToken } from "firebase-admin/auth";
import { db, FieldValue, devicesRef, firebaseApp, getPledge, pledgesRef, upsertUser, verifyIdToken, type PledgeRecord , firebaseProjectId, serverEnv} from "./firebase.js";
import { getAuth } from "firebase-admin/auth";
import { checkDevices, forfeitActivePledges } from "./forfeit.js";
import { apnsConfigured } from "./apns.js";
import { privacyHtml, termsHtml } from "./legal.js";
import { steveReply, steveVoiceSession } from "./steve.js";

type Env = { Variables: { user: DecodedIdToken } };

const app = new Hono<Env>();
app.use("*", logger());

app.onError((err, c) => {
  const status = (err as any).status ?? 500;
  if (status >= 500) console.error(err);
  return c.json({ error: err.message ?? "Internal error" }, status);
});

// Says which world this server is (dev or prod) and which Firebase project it uses.
app.get("/", (c) => {
  let env = "unconfigured", firebaseProject = "none";
  try {
    env = serverEnv();
    firebaseProject = firebaseProjectId();
  } catch {}
  return c.json({ ok: true, service: "pledge-backend", env, firebaseProject });
});
app.get("/health", (c) => c.json({ ok: true }));

app.get("/terms", (c) => c.html(termsHtml));
app.get("/privacy", (c) => c.html(privacyHtml));

// The landing page's waitlist (web/index.html). Open to anyone, so it takes an
// email and nothing else, and the same email always lands on the same document.
app.use("/waitlist", cors({ origin: "*", allowMethods: ["POST"], maxAge: 86400 }));
app.post("/waitlist", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: "That email doesn't look right." }, 400);
  }
  const id = createHash("sha256").update(email).digest("hex").slice(0, 32);
  try {
    await db().collection("waitlist").doc(id).create({ email, createdAt: FieldValue.serverTimestamp() });
  } catch (err) {
    // 6 = ALREADY_EXISTS: they joined before, which is fine.
    if ((err as { code?: number }).code !== 6) throw err;
  }
  return c.json({ ok: true });
});

// Everything below requires a Firebase ID token.
app.use("/auth/*", async (c, next) => {
  c.set("user", await verifyIdToken(c.req.header("authorization")));
  await next();
});
app.use("/pledge/*", async (c, next) => {
  c.set("user", await verifyIdToken(c.req.header("authorization")));
  await next();
});
app.use("/pledges", async (c, next) => {
  c.set("user", await verifyIdToken(c.req.header("authorization")));
  await next();
});
app.use("/device", async (c, next) => {
  c.set("user", await verifyIdToken(c.req.header("authorization")));
  await next();
});
app.use("/heartbeat", async (c, next) => {
  c.set("user", await verifyIdToken(c.req.header("authorization")));
  await next();
});
app.use("/pledge", async (c, next) => {
  c.set("user", await verifyIdToken(c.req.header("authorization")));
  await next();
});
app.use("/account", async (c, next) => {
  c.set("user", await verifyIdToken(c.req.header("authorization")));
  await next();
});

app.use("/steve/*", async (c, next) => {
  c.set("user", await verifyIdToken(c.req.header("authorization")));
  await next();
});

// Steve, the coach, talking (src/steve.ts). The OpenAI key stays on the server.
app.post("/steve/chat", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  return c.json(await steveReply(c.get("user").uid, body.messages, body.context ?? {}));
});

// A short-lived key for one live voice conversation with Steve (src/steve.ts).
app.post("/steve/voice", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  return c.json(await steveVoiceSession(c.get("user").uid, body.context ?? {}));
});

app.post("/auth/firebase/signup", async (c) => {
  const decoded = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const user = await upsertUser(decoded, {
    displayName: typeof body.displayName === "string" ? body.displayName : undefined,
  });
  return c.json({ uid: user.uid, email: user.email, displayName: user.displayName });
});

// No money anywhere (owner, 20 Nov 2026, the coach pivot: App Review
// rejected money penalties under guideline 3.2.2). A pledge is a promise.
const TIME_MIN = 0;
const TIME_MAX = 24 * 60;
const DURATION_MIN = 1;
const DURATION_MAX = 365;

/** The phone registers its Apple push token so deletion can be detected. */
app.post("/device", async (c) => {
  const decoded = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!/^[0-9a-f]{32,200}$/i.test(token)) return c.json({ error: "token must be an APNs device token" }, 400);
  await upsertUser(decoded);
  const now = new Date().toISOString();
  const ref = devicesRef(decoded.uid).doc(token.toLowerCase());
  const existing = (await ref.get()).data();
  await ref.set(
    {
      token: token.toLowerCase(),
      platform: "ios",
      registeredAt: existing?.registeredAt ?? now,
      lastSeenAt: now,
      // Re-registering means the app is installed again; a fresh install
      // gets a new token anyway, but be safe.
      unregisteredAt: null,
    },
    { merge: true }
  );
  return c.json({ ok: true, pushConfigured: apnsConfigured() });
});

/**
 * The app reports in whenever it runs. Losing Screen Time access while a
 * pledge is active ends it (forfeited; nothing is charged).
 */
app.post("/heartbeat", async (c) => {
  const decoded = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const screenTimeAuthorized = body.screenTimeAuthorized !== false;
  await upsertUser(decoded, { lastHeartbeatAt: new Date().toISOString(), screenTimeAuthorized });

  let forfeited: string[] = [];
  if (!screenTimeAuthorized) {
    forfeited = await forfeitActivePledges(decoded.uid, "screen_time_revoked");
  }
  const activeSnap = await pledgesRef(decoded.uid).where("status", "==", "active").get();
  return c.json({ ok: true, forfeited, active: activeSnap.docs.map((d) => d.id) });
});

/** Vercel cron: ping every device with an active pledge; end the pledges of deleted ones. */
app.get("/cron/check-devices", async (c) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || c.req.header("authorization") !== `Bearer ${secret}`) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  if (!apnsConfigured()) return c.json({ error: "APNs is not configured" }, 500);
  const report = await checkDevices();
  console.log("check-devices:", JSON.stringify(report));
  return c.json(report);
});

const ID_RE = /^[a-z0-9]{6,32}$/;
const PURPOSE_MAX = 280;

/** Creates a pledge. Several may be active at once, one per selection of apps. */
app.post("/pledge", async (c) => {
  const decoded = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  // Older app builds still send pledgeValue; it is ignored.
  const timeValue = Number(body.timeValue);
  // Older app builds send no duration; they run for 30 days.
  const durationDays = body.durationDays === undefined ? 30 : Number(body.durationDays);
  const id = typeof body.id === "string" ? body.id : Math.random().toString(36).slice(2, 12);

  if (!ID_RE.test(id)) return c.json({ error: "id must be 6-32 lowercase letters or digits" }, 400);
  // What the time is for, in the user's words; optional, kept with the pledge.
  const purpose = typeof body.purpose === "string" ? body.purpose.trim() : "";
  if (purpose.length > PURPOSE_MAX) return c.json({ error: `purpose must be at most ${PURPOSE_MAX} characters` }, 400);
  if (!Number.isFinite(timeValue) || timeValue < TIME_MIN || timeValue > TIME_MAX) {
    return c.json({ error: `timeValue must be between ${TIME_MIN} and ${TIME_MAX} minutes` }, 400);
  }
  if (!Number.isInteger(durationDays) || durationDays < DURATION_MIN || durationDays > DURATION_MAX) {
    return c.json({ error: `durationDays must be between ${DURATION_MIN} and ${DURATION_MAX}` }, 400);
  }

  await upsertUser(decoded);
  const ref = pledgesRef(decoded.uid).doc(id);
  const existing = (await ref.get()).data();
  if (existing) return c.json({ id, ...existing });

  const startedAt = typeof body.startedAt === "string" ? new Date(body.startedAt) : new Date();
  if (Number.isNaN(startedAt.getTime()) || startedAt.getTime() > Date.now() + 60_000) {
    return c.json({ error: "startedAt must be a past ISO date" }, 400);
  }
  const record = {
    timeValue,
    durationDays,
    status: "active" as const,
    createdAt: startedAt.toISOString(),
    endsAt: new Date(startedAt.getTime() + durationDays * 86400000).toISOString(),
    ...(purpose ? { purpose } : {}),
  };
  await ref.set(record);
  return c.json({ id, ...record });
});

/** Active pledges; with ?status=all, ended ones too (Account, "Past pledges"), newest first. */
app.get("/pledges", async (c) => {
  const ref = pledgesRef(c.get("user").uid);
  const snap = c.req.query("status") === "all" ? await ref.get() : await ref.where("status", "==", "active").get();
  const pledges = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as PledgeRecord)
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  return c.json({ pledges });
});

/**
 * Deletes the account (Apple requires it in the app): every Firestore record
 * of the user, then the Firebase user. Running pledges simply end with it.
 */
app.delete("/account", async (c) => {
  const uid = c.get("user").uid;
  await db().recursiveDelete(db().collection("users").doc(uid));
  await getAuth(firebaseApp()).deleteUser(uid);
  return c.json({ deleted: true });
});

app.post("/pledge/:id/complete", async (c) => {
  const uid = c.get("user").uid;
  const pledge = await getPledge(uid, c.req.param("id"));
  if (!pledge) return c.json({ error: "No such pledge" }, 404);
  if (pledge.status === "active") {
    await pledgesRef(uid)
      .doc(pledge.id)
      .set({ status: "completed", completedAt: new Date().toISOString() }, { merge: true });
  }
  return c.json({ id: pledge.id, status: pledge.status === "active" ? "completed" : pledge.status });
});

/** Giving up: the pledge ends early and the apps unlock. Costs nothing. */
app.post("/pledge/:id/give-up", async (c) => {
  const uid = c.get("user").uid;
  const pledge = await getPledge(uid, c.req.param("id"));
  if (!pledge) return c.json({ error: "No such pledge" }, 404);
  if (pledge.status === "active") {
    await pledgesRef(uid)
      .doc(pledge.id)
      .set({ status: "given_up", givenUpAt: new Date().toISOString() }, { merge: true });
  }
  return c.json({ id: pledge.id, status: pledge.status === "active" ? "given_up" : pledge.status });
});

const DAY_MS = 24 * 60 * 60 * 1000;
const BREAKS_PER_DAY = 3;

/**
 * A free 5-minute break, up to three a day per pledge; the pledge keeps
 * running. `day` is the phone's local date, so "a day" matches what the user
 * sees; it must be within a day of the server's clock. Each break is kept
 * in users/{uid}/pledges/{id}/breaks.
 */
app.post("/pledge/:id/break", async (c) => {
  const uid = c.get("user").uid;
  const body = await c.req.json().catch(() => ({}));
  const day = typeof body.day === "string" ? body.day : "";
  const dayMs = Date.parse(`${day}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(dayMs) || Math.abs(dayMs - Date.now()) > 1.5 * DAY_MS) {
    return c.json({ error: "day must be today's date as YYYY-MM-DD" }, 400);
  }
  const pledge = await getPledge(uid, c.req.param("id"));
  if (!pledge) return c.json({ error: "No such pledge" }, 404);
  if (pledge.status !== "active") return c.json({ error: "This pledge is not running" }, 409);

  const breaks = pledgesRef(uid).doc(pledge.id).collection("breaks");
  const result = await db().runTransaction(async (tx) => {
    const today = await tx.get(breaks.where("day", "==", day));
    if (today.size >= BREAKS_PER_DAY) return { used: today.size, ok: false };
    tx.create(breaks.doc(), { day, createdAt: new Date().toISOString() });
    return { used: today.size + 1, ok: true };
  });
  if (!result.ok) return c.json({ error: "No breaks left today", used: BREAKS_PER_DAY, left: 0 }, 429);
  return c.json({ ok: true, used: result.used, left: BREAKS_PER_DAY - result.used });
});

export default app;
