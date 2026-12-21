import axios from "axios";
import { signOut as firebaseSignOut } from "firebase/auth";
import { API_URL } from "../config";
import { auth } from "../firebaseConfig";
import { loadPledges, savePledges } from "./pledges";
import { reassertBlocks, stopPledgeMonitoring } from "../screens/home/home.controller";

/** Calls for the Account screens. Every call needs the signed-in user. */
const headers = async () => {
  const user = auth.currentUser;
  if (!user) throw new Error("You are signed out.");
  return { Authorization: `Bearer ${await user.getIdToken()}` };
};

export type PastPledge = {
  id: string;
  timeValue?: number;
  durationDays: number;
  /** "surrendered" is a give-up from before the coach pivot, when it cost money. */
  status: "active" | "given_up" | "surrendered" | "completed" | "forfeited";
  createdAt: string;
  endsAt: string;
  completedAt?: string;
  givenUpAt?: string;
  chargedAt?: string;
};

/** Every pledge on the account, newest first; Account shows the ended ones. */
export async function fetchAllPledges(): Promise<PastPledge[]> {
  const { data } = await axios.get<{ pledges: PastPledge[] }>(`${API_URL}/pledges?status=all`, {
    headers: await headers(),
  });
  return data.pledges;
}

/** Stops every pledge on this phone: Screen Time schedules and local storage. */
async function clearLocalPledges() {
  const pledges = await loadPledges().catch(() => []);
  pledges.forEach((p) => stopPledgeMonitoring(p.id));
  await savePledges([]);
  reassertBlocks([]);
}

/** Deletes the account and everything on it; running pledges simply end. */
export async function deleteAccount(): Promise<void> {
  await axios.delete(`${API_URL}/account`, { headers: await headers() });
  await clearLocalPledges();
  await firebaseSignOut(auth).catch(() => {});
}

/** Signs out. Only offered when no pledge runs (Account blocks it otherwise). */
export async function signOut(): Promise<void> {
  await clearLocalPledges();
  await firebaseSignOut(auth);
}
