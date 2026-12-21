import { Pledge } from "../../types";
import { DailyUsage, isOnBreak } from "./home.controller";

const DAY = 24 * 60 * 60 * 1000;

/**
 * The one thing Steve says on Home, for right now (Paper, Coach E: "Steve
 * is home"). Plain rules from the state of the pledges, the hour, and when
 * the user told him the phone gets them. No model, no network.
 */
export function steveLine(opts: {
  pledges: Pledge[];
  usage: Record<string, DailyUsage>;
  accessOff: boolean;
  when: string | null;
  now?: Date;
}): string {
  const { pledges, usage, accessOff, when } = opts;
  const now = opts.now ?? new Date();
  const h = now.getHours();
  const w = (when ?? "").toLowerCase();

  if (accessOff) return "I can't see your Screen Time anymore, so I can't keep your apps locked.";
  if (pledges.length === 0) return "Nothing set up yet. Want to make a plan together?";
  if (pledges.some((p) => isOnBreak(p, now.getTime()))) return "Five minutes. Enjoy it, then back to it.";
  if (pledges.some((p) => usage[p.id]?.limitReached)) return "That's it for today. You stopped right at your limit. Proud of you.";

  const close = pledges.some((p) => {
    const u = usage[p.id];
    if (!u || p.timeValue === 0) return false;
    return p.timeValue - u.usedMinutes <= Math.max(5, p.timeValue * 0.2);
  });
  if (close) return "Almost at your limit. Maybe save the rest for later?";

  // The hour the user said gets them.
  if (/bed|sleep|night/.test(w) && h >= 20) return "Almost bedtime. That's usually when it gets you. Phone down soon?";
  if (/wake|morning/.test(w) && h >= 5 && h < 10) return "Morning. Give yourself ten minutes before the first scroll?";
  if (/work/.test(w) && h >= 9 && h < 18) return "Work hours. I'll keep the noise out for you.";
  if (/stud/.test(w) && h >= 8 && h < 20) return "Study time? I'll keep the noise out for you.";
  if (/friend|people/.test(w) && h >= 18) return "Out with people tonight? Leave it in your pocket.";

  // How far along the first pledge is.
  const p = pledges[0];
  const day = Math.max(1, Math.floor((now.getTime() - new Date(p.startedAt).getTime()) / DAY) + 1);
  if (day === 1) return "Day one. Let's make it a good one.";
  if (day >= p.durationDays) return "Last day. You're nearly there.";
  return `Day ${day} of ${p.durationDays}. You're doing great, keep going.`;
}
