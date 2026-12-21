import axios from "axios";
import { API_URL } from "../config";
import { auth } from "../firebaseConfig";
import { Pledge } from "../types";
import { updatePledge } from "./pledges";

interface PledgeData {
  id: string;
  timeValue: number;
  durationDays: number;
  /** What the time is for; optional. */
  purpose?: string;
  /** ISO date; lets a pledge created earlier (migrated) keep its real end date. */
  startedAt?: string;
}

const authHeaders = (idToken: string) => ({ Authorization: `Bearer ${idToken}` });

/** Records a new pledge on the backend, so it can follow it (ends, give-ups, breaks). */
export async function sendPledgeData(data: PledgeData, idToken: string) {
  const response = await axios.post(`${API_URL}/pledge`, data, { headers: authHeaders(idToken) });
  return response.data;
}

/** Marks a pledge as completed. Best effort. */
export async function completePledge(id: string, idToken: string) {
  const response = await axios.post(`${API_URL}/pledge/${id}/complete`, {}, {
    headers: authHeaders(idToken),
  });
  return response.data;
}

/** Gives up a pledge: it ends now. Costs nothing (no money since the coach pivot). */
export async function giveUpPledge(id: string, idToken: string) {
  const { data } = await axios.post<{ id: string; status: string }>(`${API_URL}/pledge/${id}/give-up`, {}, {
    headers: authHeaders(idToken),
  });
  return data;
}

/**
 * A free 5-minute break on a pledge that keeps running, at most three a
 * local day; the backend counts them. `day` is the phone's date, YYYY-MM-DD.
 */
export async function takeBreak(idToken: string, pledgeId: string, day: string) {
  const { data } = await axios.post<{ ok: boolean; used: number; left: number }>(
    `${API_URL}/pledge/${pledgeId}/break`,
    { day },
    { headers: authHeaders(idToken) }
  );
  return data;
}

/** An ID token, after making sure the backend knows this pledge. */
export async function syncedIdToken(pledge: Pledge): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("You are signed out. Sign in again.");
  const idToken = await user.getIdToken();
  if (!pledge.synced) {
    // Carried over from the old build: the backend must know it first.
    await sendPledgeData(
      {
        id: pledge.id,
        timeValue: pledge.timeValue,
        durationDays: pledge.durationDays,
        startedAt: pledge.startedAt,
      },
      idToken
    );
    await updatePledge(pledge.id, { synced: true });
  }
  return idToken;
}
