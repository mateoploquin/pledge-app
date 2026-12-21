/**
 * Numbers the app and the report extension share for the coach's opening
 * (Paper 07, "Coach D · Max, one continuous take"). The app draws the sun
 * and the three dots; the extension (targets/ReportExtension/CoachTake.swift)
 * draws the same sun and dots in the same places, so the hand-overs between
 * the two don't show. Change one side, change the other.
 */

/**
 * The coach's name, the only place it's spelled out (owner, 20 Nov 2026:
 * Steve, was Max). The code still calls the sun component Max.
 */
export const COACH_NAME = "Steve";

/** TEMP (23 Nov 2026): jump straight to the film and tint the app's sun and
 * dots red, to measure the hand-overs on the simulator. Must be false. */
export const DEBUG_HANDOVER = false;

/** Same as TakeLayout in CoachTake.swift. */
export const LAYOUT = {
  /** The sun's centre, as a share of the screen's height. */
  sunY: 0.3,
  sunSize: 92,
  /** The three dots: 22 pt, 38 pt apart, centre to centre. */
  dotSize: 22,
  dotStep: 38,
  /** The lines start this far under the sun's centre. */
  linesBelowSun: 160,
  /** Where the sun settles for the questions, and how small. */
  askSunY: 0.17,
  askSunScale: 0.52,
};

/** Take.end in CoachTake.swift, in ms. */
export const TAKE_MS = 41400;
/** About how long iOS takes to start the extension and draw its first frame. */
export const REPORT_START_MS = 900;

/**
 * What Max says before Screen Time, one line at a time (ms from the start).
 * Unhurried pauses between lines (owner, 20 Nov 2026: "a bit longer"),
 * written the way someone talks (owner: "more casual").
 */
export const HELLO: { at: number; text: string }[] = [
  { at: 500, text: "Hey there." },
  { at: 3600, text: `I'm ${COACH_NAME}.` },
  { at: 6600, text: "I'm here to help you get your time back from your phone." },
  // What it's for, in Steve's words (owner, 20 Nov 2026): out of the noise,
  // into the signal. The owner's "..." meant pauses, which the timings
  // give; the lines themselves carry no ellipses.
  { at: 10400, text: "Less of the noise," },
  { at: 13300, text: "more of the *signal*." },
  // Sets up the ask, so it's clear what he wants to look at (owner, 21 Dec 2026:
  // each line should follow from the one before, like a conversation).
  { at: 16600, text: "But first, I want to see where your time actually goes." },
];
/** The ask, with the take's one button. */
export const ASK = { at: 20800, text: "Mind if I look at your Screen Time? It stays on your phone." };

/** The first question, and its quick answers. */
export const FIRST_QUESTION = "So tell me. When do you most wish you weren't on it?";
export const WHEN_ANSWERS = ["When I wake up", "At work", "In bed", "With friends", "Studying"] as const;
