import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { getFirestore, FieldValue, type Firestore } from "firebase-admin/firestore";

let app: App | undefined;

function loadServiceAccount(): Record<string, string> {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT is not set. Paste the service-account JSON (raw or base64)."
    );
  }
  const json = raw.trim().startsWith("{")
    ? raw
    : Buffer.from(raw, "base64").toString("utf8");
  return JSON.parse(json);
}

/** The Firebase project real users live in. Everything else is development. */
export const PRODUCTION_PROJECT = "pledgetrial";

/** The project this server's service account belongs to. */
export function firebaseProjectId(): string {
  return loadServiceAccount().project_id ?? "unknown";
}

/** "production" on real users' data, "development" on anything else (owner, 20 Nov 2026). */
export function serverEnv(): "production" | "development" {
  return firebaseProjectId() === PRODUCTION_PROJECT ? "production" : "development";
}

export function firebaseApp(): App {
  if (!app) {
    app = getApps()[0] ?? initializeApp({ credential: cert(loadServiceAccount()) });
  }
  return app;
}

export function db(): Firestore {
  return getFirestore(firebaseApp());
}

export { FieldValue };

export async function verifyIdToken(authorization?: string): Promise<DecodedIdToken> {
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    throw Object.assign(new Error("Missing bearer token"), { status: 401 });
  }
  const auth = getAuth(firebaseApp()); // config errors surface as 500, not 401
  try {
    return await auth.verifyIdToken(token);
  } catch (err) {
    throw Object.assign(new Error("Invalid or expired token"), { status: 401, cause: err });
  }
}

export type UserRecord = {
  uid: string;
  email?: string;
  displayName?: string;
  timeValue?: number;
  durationDays?: number;
  createdAt?: string;
  updatedAt?: string;
  lastHeartbeatAt?: string;
  screenTimeAuthorized?: boolean;
};

/** "surrendered" is the old name for giving up, on records from before 20 Nov 2026. */
export type PledgeStatus = "active" | "given_up" | "surrendered" | "completed" | "forfeited";
export type ForfeitReason = "app_deleted" | "screen_time_revoked";

export type PledgeRecord = {
  id: string;
  /** Old records only: the money pledged before the app dropped money (20 Nov 2026). */
  pledgeValue?: number;
  timeValue: number;
  durationDays: number;
  status: PledgeStatus;
  createdAt: string;
  endsAt: string;
  completedAt?: string;
  givenUpAt?: string;
  forfeitedAt?: string;
  forfeitReason?: ForfeitReason;
  /** Breaks live in the "breaks" subcollection, one doc each ({ day, createdAt }). */
};

export type DeviceRecord = {
  token: string;
  platform: "ios";
  registeredAt: string;
  lastSeenAt: string;
  /** Set once APNs reported the token as unregistered (app deleted). */
  unregisteredAt?: string;
};

export const devicesRef = (uid: string) =>
  db().collection("users").doc(uid).collection("devices");

export const pledgesRef = (uid: string) =>
  db().collection("users").doc(uid).collection("pledges");

export async function getPledge(uid: string, id: string): Promise<PledgeRecord | undefined> {
  const snap = await pledgesRef(uid).doc(id).get();
  return snap.exists ? ({ id, ...snap.data() } as PledgeRecord) : undefined;
}

export async function getUser(uid: string): Promise<UserRecord | undefined> {
  const snap = await db().collection("users").doc(uid).get();
  return snap.exists ? ({ uid, ...snap.data() } as UserRecord) : undefined;
}

export async function upsertUser(
  decoded: DecodedIdToken,
  extra: Partial<UserRecord> = {}
): Promise<UserRecord> {
  const ref = db().collection("users").doc(decoded.uid);
  const now = new Date().toISOString();
  const existing = (await ref.get()).data() as UserRecord | undefined;

  const data: Partial<UserRecord> = {
    email: decoded.email ?? existing?.email,
    displayName: extra.displayName ?? decoded.name ?? existing?.displayName,
    ...extra,
    updatedAt: now,
    createdAt: existing?.createdAt ?? now,
  };
  // Firestore rejects undefined values.
  for (const key of Object.keys(data) as (keyof UserRecord)[]) {
    if (data[key] === undefined) delete data[key];
  }
  await ref.set(data, { merge: true });
  return { uid: decoded.uid, ...existing, ...data };
}
