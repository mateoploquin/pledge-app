import { requireNativeModule, requireNativeViewManager } from "expo-modules-core";
import React, { useMemo } from "react";
import { Platform, StyleProp, View, ViewStyle } from "react-native";

/** Which window of Screen Time to show. */
export type ReportRange = "today" | "yesterday" | "week";

type NativeProps = {
  context: "totalActivity" | "topApps" | "overview" | "socialCut" | "recovered" | "timeBack" | "coachTake" | "coachTakePreview";
  startMs: number;
  endMs: number;
  segment: "hourly" | "daily" | "weekly";
  familyActivitySelection?: string | null;
  textColor?: string;
  mutedColor?: string;
  accentColor?: string;
  fontSize?: number;
  maxApps?: number;
  anchorMs?: number;
  familyActivitySelections?: string[];
  limitMinutes?: number;
  style?: StyleProp<ViewStyle>;
};

let NativeReport: React.ComponentType<NativeProps> | null = null;
let extensionBundled = false;
if (Platform.OS === "ios") {
  try {
    NativeReport = requireNativeViewManager("PledgeActivityReport");
    extensionBundled = requireNativeModule("PledgeActivityReport").isExtensionBundled();
  } catch {
    NativeReport = null;
  }
}

/**
 * False on builds without the ReportExtension: older dev clients, and store
 * builds made while Apple reviews the extension's Family Controls approval
 * (see docs/release.md). Every Screen Time panel is hidden then.
 */
export const isActivityReportAvailable = () => NativeReport !== null && extensionBundled;

/** Height of one row drawn by the extension's TopAppsView. Keep in sync. */
export const TOP_APPS_ROW_HEIGHT = 52;
/** Space between the total and the rows in the extension's OverviewView. */
export const OVERVIEW_GAP = 16;

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Converts a named range into the interval Apple's filter expects. */
export function rangeToInterval(range: ReportRange, now = Date.now()) {
  const today = startOfDay(now);
  switch (range) {
    case "yesterday":
      return { startMs: today - DAY, endMs: today, segment: "daily" as const };
    case "week":
      return { startMs: today - 6 * DAY, endMs: now, segment: "daily" as const };
    default:
      return { startMs: today, endMs: now, segment: "daily" as const };
  }
}

type CommonProps = {
  range?: ReportRange;
  /** Base64 FamilyActivitySelection to restrict the report to (optional). */
  familyActivitySelection?: string | null;
  textColor?: string;
  mutedColor?: string;
  accentColor?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * The total time as one number, e.g. "4h 12m". Drawn by the system from the
 * user's real Screen Time; our code never sees the value. Give it a height.
 */
export const TotalScreenTime: React.FC<CommonProps & { fontSize?: number }> = ({
  range = "today",
  familyActivitySelection,
  textColor,
  mutedColor,
  accentColor,
  fontSize = 44,
  style,
}) => {
  const interval = useMemo(() => rangeToInterval(range), [range]);
  if (!NativeReport) return React.createElement(View, { style });
  return React.createElement(NativeReport, {
    context: "totalActivity",
    ...interval,
    familyActivitySelection,
    textColor,
    mutedColor,
    accentColor,
    fontSize,
    style,
  });
};

/** The apps that took the most time, icon + name + duration + bar. */
export const TopApps: React.FC<CommonProps & { maxApps?: number }> = ({
  range = "today",
  familyActivitySelection,
  textColor,
  mutedColor,
  accentColor,
  maxApps = 5,
  style,
}) => {
  const interval = useMemo(() => rangeToInterval(range), [range]);
  const height = maxApps * TOP_APPS_ROW_HEIGHT;
  if (!NativeReport) return React.createElement(View, { style: [{ height }, style] });
  return React.createElement(NativeReport, {
    context: "topApps",
    ...interval,
    familyActivitySelection,
    textColor,
    mutedColor,
    accentColor,
    maxApps,
    style: [{ height }, style],
  });
};

/**
 * The total and the top apps in one system-drawn view. Prefer this over
 * TotalScreenTime + TopApps on the same screen: one report instance is
 * reliable, two share an extension process and the second can come up blank.
 */
export const ScreenTimeOverview: React.FC<CommonProps & { fontSize?: number; maxApps?: number }> = ({
  range = "today",
  familyActivitySelection,
  textColor,
  mutedColor,
  accentColor,
  fontSize = 44,
  maxApps = 3,
  style,
}) => {
  const interval = useMemo(() => rangeToInterval(range), [range]);
  const height = Math.round(fontSize * 1.25) + OVERVIEW_GAP + maxApps * TOP_APPS_ROW_HEIGHT;
  if (!NativeReport) return React.createElement(View, { style: [{ height }, style] });
  return React.createElement(NativeReport, {
    context: "overview",
    ...interval,
    familyActivitySelection,
    textColor,
    mutedColor,
    accentColor,
    fontSize,
    maxApps,
    style: [{ height }, style],
  });
};

/** Height the extension's SocialCutView lays out in. */
export const SOCIAL_CUT_HEIGHT = 440;

/**
 * The mirror: last week's social media hours counting up, the apps they
 * went to and "Two full days of daylight you didn't see." Plays once when
 * it appears. All apps, every device.
 */
export const SocialCut: React.FC<Omit<CommonProps, "range" | "familyActivitySelection">> = ({
  textColor,
  mutedColor,
  accentColor,
  style,
}) => {
  const interval = useMemo(() => rangeToInterval("week"), []);
  const height = SOCIAL_CUT_HEIGHT;
  if (!NativeReport) return React.createElement(View, { style: [{ height }, style] });
  return React.createElement(NativeReport, {
    context: "socialCut",
    ...interval,
    textColor,
    mutedColor,
    accentColor,
    style: [{ height }, style],
  });
};

/** Height the extension's RecoveredView lays out in. */
export const RECOVERED_HEIGHT = 230;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Daily use of the pledged apps before Pledge vs since, and the hours that
 * came back, drawn by the system. The window runs from 7 days before the
 * start day of the first pledge to now; the extension does the comparing
 * (method in docs/product.md, "Time back").
 */
export const TimeRecovered: React.FC<{
  /** ISO start of every running pledge; the earliest anchors the comparison. */
  startedAt: string[];
  /** Base64 FamilyActivitySelection of every running pledge. */
  selections: string[];
  textColor?: string;
  mutedColor?: string;
  accentColor?: string;
  style?: StyleProp<ViewStyle>;
}> = ({ startedAt, selections, textColor, mutedColor, accentColor, style }) => {
  const anchorMs = useMemo(() => Math.min(...startedAt.map((s) => new Date(s).getTime())), [startedAt]);
  const interval = useMemo(
    () => ({ startMs: startOfDay(anchorMs) - 7 * DAY_MS, endMs: Date.now(), segment: "daily" as const }),
    [anchorMs]
  );
  const height = RECOVERED_HEIGHT;
  if (!NativeReport) return React.createElement(View, { style: [{ height }, style] });
  return React.createElement(NativeReport, {
    context: "recovered",
    ...interval,
    anchorMs,
    familyActivitySelections: selections,
    textColor,
    mutedColor,
    accentColor,
    style: [{ height }, style],
  });
};

/** Height the extension's TimeBackView lays out in. */
export const TIME_BACK_HEIGHT = 140;

/**
 * The limit step: "You get back / 8 years / of your life.", from last week's
 * daily time on the chosen apps less the limit, over an 80-year life. Drawn by the system from the user's
 * real Screen Time; the limit reaches the extension through the App Group as
 * it changes, so the picture follows the slider without restarting.
 */
export const TimeBack: React.FC<{
  familyActivitySelection?: string | null;
  limitMinutes: number;
  textColor?: string;
  mutedColor?: string;
  accentColor?: string;
  style?: StyleProp<ViewStyle>;
}> = ({ familyActivitySelection, limitMinutes, textColor, mutedColor, accentColor, style }) => {
  const interval = useMemo(() => rangeToInterval("week"), []);
  const height = TIME_BACK_HEIGHT;
  if (!NativeReport) return React.createElement(View, { style: [{ height }, style] });
  return React.createElement(NativeReport, {
    context: "timeBack",
    ...interval,
    familyActivitySelection,
    limitMinutes,
    textColor,
    mutedColor,
    accentColor,
    style: [{ height }, style],
  });
};

/**
 * The coach's first look (Paper 07, "Coach D", beats E8–E11): three dots
 * spread into last week by the hour, then a life in years, then gather back
 * into the sun. Plays once, TAKE_MS long, over the whole screen: lay it
 * over the coach screen with StyleSheet.absoluteFill so its sun and dots sit
 * where the app's do (LAYOUT in src/screens/coach/coach-take.ts).
 */
export const CoachTake: React.FC<{
  style?: StyleProp<ViewStyle>;
  /**
   * The simulator, which can't run the report extension: the app plays the
   * same SwiftUI take itself (ios/Shared), on a made-up 36-hour week.
   */
  preview?: boolean;
}> = ({ style, preview = false }) => {
  const interval = useMemo(() => ({ ...rangeToInterval("week"), segment: "hourly" as const }), []);
  if (!NativeReport) return React.createElement(View, { style });
  return React.createElement(NativeReport, { context: preview ? "coachTakePreview" : "coachTake", ...interval, style });
};
