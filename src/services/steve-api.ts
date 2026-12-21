import axios from "axios";
import { AuthorizationStatus, getAuthorizationStatus } from "react-native-device-activity";
import { API_URL } from "../config";
import { auth } from "../firebaseConfig";
import { loadPledges } from "./pledges";
import { recallWhen } from "./steve-memory";
import { getTodayUsage, isOnBreak } from "../screens/home/home.controller";

export type SteveAction = "none" | "make_plan" | "break" | "past_pledges";
export type SteveTurn = { role: "user" | "assistant"; content: string };

const DAY = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * What Steve is told about the user with each message: the time, when the
 * phone gets them, and each pledge's numbers for today. No app names, no
 * account details.
 */
export async function steveContext() {
  const now = new Date();
  const pledges = await loadPledges().catch(() => []);
  return {
    localTime: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
    weekday: WEEKDAYS[now.getDay()],
    when: await recallWhen(),
    screenTimeOn: getAuthorizationStatus() === AuthorizationStatus.approved,
    pledges: pledges.map((p) => {
      const u = getTodayUsage(p.id, p.timeValue);
      return {
        minutesPerDay: p.timeValue,
        durationDays: p.durationDays,
        day: Math.max(1, Math.floor((now.getTime() - new Date(p.startedAt).getTime()) / DAY) + 1),
        usedToday: u.usedMinutes,
        limitReached: u.limitReached,
        onBreak: isOnBreak(p),
        purpose: p.purpose,
      };
    }),
  };
}

/** Sends the conversation so far; returns what Steve says and what he offers to do. */
export async function talkToSteve(messages: SteveTurn[]): Promise<{ reply: string; action: SteveAction }> {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in to talk to Steve.");
  const { data } = await axios.post(
    `${API_URL}/steve/chat`,
    { messages, context: await steveContext() },
    { headers: { Authorization: `Bearer ${await user.getIdToken()}` }, timeout: 30000 }
  );
  return data;
}
