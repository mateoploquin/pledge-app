/**
 * Fills the DEV Firebase project with fake users and pledges, so the dev
 * server and the simulator have something to show (owner, 20 Nov 2026).
 * Refuses to touch production. Run with the dev service account:
 *
 *   FIREBASE_SERVICE_ACCOUNT="$(cat firebase-dev-service-account.json)" npm run seed:dev
 *   ... npm run seed:dev -- --reset   (removes the fake users first)
 *
 * Every fake user's uid starts with "seed-" and their email ends in
 * @pledge.test, so they never mix with people who sign in for real.
 */
import { getAuth } from "firebase-admin/auth";
import { PRODUCTION_PROJECT, db, firebaseApp, firebaseProjectId } from "./firebase.js";

const DAY = 86400000;
const iso = (msAgo: number) => new Date(Date.now() - msAgo).toISOString();

type FakePledge = {
  daysAgo: number;
  durationDays: number;
  timeValue: number;
  status: "active" | "completed" | "given_up" | "forfeited";
  purpose?: string;
  breaksToday?: number;
};

const PEOPLE: { name: string; pledges: FakePledge[] }[] = [
  { name: "Alex Rivera", pledges: [{ daysAgo: 3, durationDays: 15, timeValue: 30, status: "active", purpose: "Sleep", breaksToday: 1 }] },
  {
    name: "Sam Okafor",
    pledges: [
      { daysAgo: 40, durationDays: 30, timeValue: 45, status: "completed", purpose: "Focus" },
      { daysAgo: 6, durationDays: 7, timeValue: 20, status: "active", purpose: "People" },
    ],
  },
  { name: "Jules Martin", pledges: [{ daysAgo: 12, durationDays: 15, timeValue: 15, status: "given_up" }] },
  { name: "Noor Haddad", pledges: [{ daysAgo: 9, durationDays: 30, timeValue: 60, status: "forfeited", purpose: "Presence" }] },
  { name: "Kai Tanaka", pledges: [] },
];

async function main() {
  const project = firebaseProjectId();
  if (project === PRODUCTION_PROJECT) {
    console.error(`Refusing to seed "${project}": that is production. Use the dev service account.`);
    process.exit(1);
  }
  const auth = getAuth(firebaseApp());
  const users = db().collection("users");

  if (process.argv.includes("--reset")) {
    const seeded = (await users.get()).docs.filter((d) => d.id.startsWith("seed-"));
    for (const d of seeded) {
      await db().recursiveDelete(d.ref);
      await auth.deleteUser(d.id).catch(() => {});
    }
    console.log(`Removed ${seeded.length} fake users from ${project}.`);
  }

  for (const [i, person] of PEOPLE.entries()) {
    const uid = `seed-${i + 1}`;
    const email = `dev${i + 1}@pledge.test`;
    await auth.createUser({ uid, email, displayName: person.name }).catch((e) => {
      if (e?.code !== "auth/uid-already-exists") throw e;
    });
    await users.doc(uid).set(
      { email, displayName: person.name, createdAt: iso(60 * DAY), updatedAt: iso(0), screenTimeAuthorized: true, seeded: true },
      { merge: true }
    );
    for (const [j, p] of person.pledges.entries()) {
      const id = `seed${i + 1}p${j + 1}`;
      const start = Date.now() - p.daysAgo * DAY;
      const ref = users.doc(uid).collection("pledges").doc(id);
      await ref.set({
        timeValue: p.timeValue,
        durationDays: p.durationDays,
        status: p.status,
        createdAt: new Date(start).toISOString(),
        endsAt: new Date(start + p.durationDays * DAY).toISOString(),
        ...(p.purpose ? { purpose: p.purpose } : {}),
        ...(p.status === "completed" ? { completedAt: new Date(start + p.durationDays * DAY).toISOString() } : {}),
        ...(p.status === "given_up" ? { givenUpAt: iso(2 * DAY) } : {}),
        ...(p.status === "forfeited" ? { forfeitedAt: iso(1 * DAY), forfeitReason: "screen_time_revoked" } : {}),
      });
      const day = new Date().toISOString().slice(0, 10);
      for (let b = 0; b < (p.breaksToday ?? 0); b++) {
        await ref.collection("breaks").doc(`seed${b + 1}`).set({ day, createdAt: iso(b * 3600000) });
      }
    }
  }
  console.log(`Seeded ${PEOPLE.length} fake users into ${project}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
