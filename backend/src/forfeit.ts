import { db, devicesRef, pledgesRef, type DeviceRecord, type ForfeitReason } from "./firebase.js";
import { sendSilentPush } from "./apns.js";

/**
 * Ends every active pledge of a user (the app was deleted or Screen Time
 * access was turned off): marks each one forfeited with the reason. Nothing
 * is charged; there is no money in Pledge (owner, 20 Nov 2026).
 */
export async function forfeitActivePledges(uid: string, reason: ForfeitReason): Promise<string[]> {
  const snap = await pledgesRef(uid).where("status", "==", "active").get();
  const now = new Date().toISOString();
  await Promise.all(
    snap.docs.map((doc) => doc.ref.set({ status: "forfeited", forfeitedAt: now, forfeitReason: reason }, { merge: true }))
  );
  return snap.docs.map((d) => d.id);
}

/**
 * Users who have at least one active pledge. Uses the grouped query when its
 * Firestore index exists, otherwise walks the users one by one (fine while
 * the user base is small).
 */
async function usersWithActivePledges(): Promise<Set<string>> {
  const uids = new Set<string>();
  try {
    const active = await db().collectionGroup("pledges").where("status", "==", "active").get();
    for (const doc of active.docs) {
      const uid = doc.ref.parent.parent?.id;
      if (uid) uids.add(uid);
    }
    return uids;
  } catch (e: any) {
    if (e?.code !== 9 && !/FAILED_PRECONDITION/.test(String(e?.message))) throw e;
  }
  const users = await db().collection("users").select().get();
  for (const user of users.docs) {
    const one = await pledgesRef(user.id).where("status", "==", "active").limit(1).get();
    if (!one.empty) uids.add(user.id);
  }
  return uids;
}

export type DeviceCheckReport = {
  usersChecked: number;
  devicesPinged: number;
  unregistered: number;
  forfeitedPledges: number;
  skipped: string[];
};

/**
 * Daily job. For every user with an active pledge, pings each registered
 * device. When Apple reports every device of that user as unregistered, the
 * app was deleted, and the user's running pledges end (forfeited).
 */
export async function checkDevices(): Promise<DeviceCheckReport> {
  const report: DeviceCheckReport = {
    usersChecked: 0,
    devicesPinged: 0,
    unregistered: 0,
    forfeitedPledges: 0,
    skipped: [],
  };

  const uids = await usersWithActivePledges();

  for (const uid of uids) {
    report.usersChecked++;
    const devices = (await devicesRef(uid).get()).docs.map((d) => d.data() as DeviceRecord);
    const live = devices.filter((d) => !d.unregisteredAt);
    if (live.length === 0) {
      // Nothing to ping: an old build without push, or already handled.
      if (devices.length === 0) report.skipped.push(`${uid}: no device registered`);
      continue;
    }

    let stillInstalled = false;
    let undecided = false;
    for (const device of live) {
      report.devicesPinged++;
      const result = await sendSilentPush(device.token);
      if (result.outcome === "delivered") {
        stillInstalled = true;
      } else if (result.outcome === "unregistered") {
        report.unregistered++;
        await devicesRef(uid)
          .doc(device.token)
          .set({ unregisteredAt: result.since ?? new Date().toISOString() }, { merge: true });
      } else {
        undecided = true;
        report.skipped.push(`${uid}: ${result.reason ?? result.status ?? "unknown"}`);
      }
    }

    if (!stillInstalled && !undecided) {
      const forfeited = await forfeitActivePledges(uid, "app_deleted");
      report.forfeitedPledges += forfeited.length;
    }
  }

  return report;
}
