import { FC, useEffect, useRef, useState } from "react";
import { AuthorizationStatus, getAuthorizationStatus } from "react-native-device-activity";
import { View, Text, ScrollView, StyleSheet, Linking, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import React from "react";
import Svg, { Circle, Path } from "react-native-svg";
import InkScreen from "../../components/ink/ink-screen";
import PillButton from "../../components/ink/pill-button";
import { Dissolve } from "../../components/ink/line";
import Lockup, { LOCKUP_SUN } from "../../components/ink/lockup";
import Caption from "../../components/ink/caption";
import Callout from "../../components/ink/callout";
import PressableScale from "../../components/buttons/pressable-scale";
import PledgeCard from "../../components/cards/pledge-card";
import { Pledge } from "../../types";
import { DailyUsage } from "./home.controller";
import { Interfaces } from "./home.interfaces";
import { useHome } from "./use-home";
import { ScreenTimeOverview, TimeRecovered, isActivityReportAvailable } from "../../../modules/pledge-activity-report";
import { color, fonts, spacing } from "../../theme/tokens";
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, SharedValue } from "react-native-reanimated";
import Max from "../coach/max";
import { LAYOUT } from "../coach/coach-take";
import { steveLine } from "./steve-line";
import { recallWhen } from "../../services/steve-memory";
import {
  ENTRANCE,
  HOME_LOGO_TOP,
  Enter,
  EntranceBlur,
  EntranceLogo,
  EntranceProvider,
  useEntranceClock,
  useGroundStyle,
  useHomeLogoStyle,
} from "./sealed-entrance";

const NO_USAGE: DailyUsage = { usedMinutes: 0, remainingMinutes: 0, limitReached: false };

/** Steve on Home: the 64 pt sun (Paper Coach E). */
const STEVE_SIZE = 64;
const STEVE_SCALE = STEVE_SIZE / LAYOUT.sunSize;
/** The sun lifting out of the logo after the seal, to Steve's place. */
const LIFT_MS = 900;

/**
 * Steve in his place on Home, in the content. Straight from the seal he is
 * hidden until the sun has lifted out of the logo and come down to him.
 */
const SteveHere: React.FC<{ hidden: boolean; onPlaced: (x: number, y: number) => void }> = ({ hidden, onPlaced }) => {
  const ref = useRef<View>(null);
  const [w, setW] = useState(0);
  return (
    <View
      ref={ref}
      style={[styles.steve, hidden && { opacity: 0 }]}
      onLayout={(e) => {
        setW(e.nativeEvent.layout.width);
        ref.current?.measureInWindow((x, y, width, height) => onPlaced(x + width / 2, y + height / 2));
      }}
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      {w > 0 && <Max mode="sun" cx={w / 2} cy={STEVE_SIZE / 2} scale={STEVE_SCALE} awake />}
    </View>
  );
};

/**
 * After the seal (owner, 23 Nov 2026: "the agent at the core"): the logo
 * has landed in Home's corner with its sun; when the blur clears, the sun
 * lifts out of the logo, as on the opener, and comes down to be Steve.
 */
const SunLift: React.FC<{ t: SharedValue<number>; to: { x: number; y: number } | null; onDone: () => void }> = ({
  t,
  to,
  onDone,
}) => {
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<"waiting" | "at-logo" | "flying" | "done">("waiting");
  useAnimatedReaction(
    () => t.value >= ENTRANCE.blurToMs,
    (now, before) => {
      if (now && !before) runOnJS(setPhase)("at-logo");
    }
  );
  useEffect(() => {
    if (phase === "at-logo") {
      const a = setTimeout(() => setPhase("flying"), 30);
      return () => clearTimeout(a);
    }
    if (phase === "flying") {
      const b = setTimeout(() => {
        setPhase("done");
        onDone();
      }, LIFT_MS + 50);
      return () => clearTimeout(b);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
  if (phase === "waiting" || phase === "done" || !to) return null;
  // The lockup's sun where the seal set the logo down (sealed-entrance.tsx).
  const k = 130 / LOCKUP_SUN.viewWidth;
  const fromX = spacing.lg + LOCKUP_SUN.cx * k;
  const fromY = insets.top + HOME_LOGO_TOP + LOCKUP_SUN.cy * k;
  const fromScale = (LOCKUP_SUN.r * 2 * k) / LAYOUT.sunSize;
  const flying = phase === "flying";
  return (
    <Max
      mode="sun"
      cx={flying ? to.x : fromX}
      cy={flying ? to.y : fromY}
      scale={flying ? STEVE_SCALE : fromScale}
      awake
    />
  );
};

const AccountIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
    <Circle cx={11} cy={8} r={4} stroke={color.text} strokeWidth={1.5} />
    <Path d="M3.5 19c1.2-3.4 4.1-5 7.5-5s6.3 1.6 7.5 5" stroke={color.text} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);

/**
 * "Talk to Steve…" (Paper Coach E): opens his conversation. No microphone
 * yet: Steve answers from rules, not a model, so for now he offers what he
 * can help with rather than taking free words.
 */
const TalkBar: React.FC<{ onPress: () => void }> = ({ onPress }) => (
  <PressableScale
    onPress={onPress}
    scaleTo={0.985}
    haptic="tap"
    accessibilityRole="button"
    accessibilityLabel="Talk to Steve"
    style={styles.talk}
  >
    <Text style={styles.talkText}>Talk to Steve…</Text>
    <View style={styles.talkSun}>
      <View style={styles.talkDot} />
    </View>
  </PressableScale>
);

/** Home (v2 Paper group "C"): every running pledge on glass, and the way to start another. */
const HomeScreen: FC<Interfaces.HomeScreenProps> = ({ navigation, route }) => {
  const { pledges, usage, startedAt, selections } = useHome(navigation);
  // Straight from the seal: Home comes into being (sealed-entrance.tsx).
  const sealed = route?.params?.entrance === "sealed";
  // The entrance starts once the pledges are loaded, not on mount.
  const clock = useEntranceClock(sealed, pledges !== null);
  const groundStyle = useGroundStyle(clock);
  const logoStyle = useHomeLogoStyle(clock);
  // When the phone gets them, from the coach's first question.
  const [when, setWhen] = useState<string | null>(null);
  useFocusEffect(
    React.useCallback(() => {
      recallWhen().then(setWhen);
    }, [])
  );
  // Where Steve sits on screen, for the sun coming down from the logo.
  const [stevePlace, setStevePlace] = useState<{ x: number; y: number } | null>(null);
  const [lifted, setLifted] = useState(!sealed);

  // Loading (a frame or two). Straight from the seal, this must look exactly
  // like the seal's last frame (dark ground, grain, the logo in its corner),
  // or the light flashes on and off before the entrance (owner, 19 Nov 2026).
  if (pledges === null)
    return sealed ? (
      <InkScreen variant="empty" backdropStyle={groundStyle} overlay={<EntranceLogo t={clock} />}>
        <View />
      </InkScreen>
    ) : (
      <InkScreen>
        <View />
      </InkScreen>
    );

  const approved = getAuthorizationStatus() === AuthorizationStatus.approved;
  // The real Screen Time of the last 7 days, drawn by the system, once access is granted.
  const showReport = isActivityReportAvailable() && approved;
  const empty = pledges.length === 0;
  // Pledges are running but Pledge can't block anything (docs/product.md).
  const accessOff = !empty && !approved;
  const said = steveLine({ pledges, usage, accessOff, when });
  // Steve's conversation, from Home: the steps in his voice.
  const makePlan = () => navigation.navigate("Instructions", { talk: true });

  // Order of coming in after the seal: account, head, each card, the report, the button.
  const reportOrder = 2 + pledges.length;
  return (
    <EntranceProvider value={sealed ? clock : null}>
    <InkScreen
      // One ground everywhere, its low sun drifting behind the glass (owner, 18 Nov 2026).
      variant="empty"
      footerBottom={40}
      backdropStyle={sealed ? groundStyle : undefined}
      overlay={
        sealed ? (
          <>
            <EntranceBlur t={clock} />
            <EntranceLogo t={clock} />
            <SunLift t={clock} to={stevePlace} onDone={() => setLifted(true)} />
          </>
        ) : undefined
      }
      footer={
        <Enter order={reportOrder + 1} style={styles.footerEnter}>
          {accessOff ? (
            <PillButton text="Open Settings" tone="primary" onPress={() => Linking.openSettings()} />
          ) : empty ? (
            <PillButton text="Make a plan with Steve" tone="primary" onPress={makePlan} />
          ) : (
            <PillButton text="New pledge" tone="quiet" onPress={makePlan} />
          )}
          <TalkBar onPress={() => navigation.navigate("Steve", { pledgeIds: pledges.map((p) => p.id) })} />
        </Enter>
      }
    >
      <View style={styles.header}>
        {/* The wordmark without its sun: the sun is Steve (Paper Coach E). */}
        <Animated.View style={sealed ? logoStyle : undefined}>
          <Lockup sun={false} />
        </Animated.View>
        <Enter order={0}>
        <PressableScale
          onPress={() => navigation.navigate("Account")}
          haptic="tap"
          hitSlop={12}
          style={styles.account}
          accessibilityRole="button"
          accessibilityLabel="Account"
        >
          <AccountIcon />
        </PressableScale>
        </Enter>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Enter order={1} style={styles.steveBlock}>
          <SteveHere hidden={!lifted} onPlaced={(x, y) => setStevePlace({ x, y })} />
          <Dissolve id={said}>
            <Text style={styles.said} accessibilityRole="header">
              {said}
            </Text>
          </Dissolve>
        </Enter>

        <Enter order={2}>
        {accessOff ? (
          <View>
            <View style={styles.dimmed}>
              {pledges.map((p) => (
                <PledgeCard
                  key={p.id}
                  pledge={p}
                  usage={usage[p.id] ?? NO_USAGE}
                  onPress={() => navigation.navigate("PledgeDetail", { id: p.id })}
                />
              ))}
            </View>
            <Callout
              title="Screen Time access is off."
              text="Pledge can't block your apps without it. Turning it off during a pledge ends that pledge."
            />
          </View>
        ) : empty ? (
          showReport && (
            <View style={styles.report}>
              <View style={styles.captionRow}>
                <Caption>Your last 7 days</Caption>
                <View style={styles.captionRule} />
              </View>
              <ScreenTimeOverview
                range="week"
                fontSize={44}
                maxApps={3}
                textColor={color.text}
                mutedColor={color.textSecondary}
                accentColor={color.text}
                style={styles.reportApps}
              />
            </View>
          )
        ) : (
          <View>
            {pledges.map((p, i) => (
              <Enter key={p.id} order={2 + i}>
                <PledgeCard
                  pledge={p}
                  usage={usage[p.id] ?? NO_USAGE}
                  onPress={() => navigation.navigate("PledgeDetail", { id: p.id })}
                />
              </Enter>
            ))}
            {/* Before vs since, drawn by the system; the one report on this screen. */}
            {showReport && selections.length > 0 && (
              <Enter order={reportOrder}>
              <TimeRecovered
                startedAt={startedAt}
                selections={selections}
                textColor={color.text}
                mutedColor={color.textSecondary}
                accentColor={color.text}
                style={styles.recovered}
              />
              </Enter>
            )}
          </View>
        )}
        </Enter>
      </ScrollView>
    </InkScreen>
    </EntranceProvider>
  );
};

const styles = StyleSheet.create({
  footerEnter: { alignSelf: "stretch", alignItems: "stretch", gap: 12 },
  talk: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(248,240,230,0.14)",
    backgroundColor: "rgba(48,27,23,0.9)",
    paddingLeft: 20,
    paddingRight: 8,
  },
  talkText: { flex: 1, fontFamily: fonts.ui, fontSize: 16, lineHeight: 20, color: color.textTertiary },
  talkSun: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  talkDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: color.text,
    shadowColor: "#FFE3C4",
    shadowOpacity: 0.5,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 4 },
  account: { width: 44, height: 44, alignItems: "flex-end", justifyContent: "center" },
  scroll: { paddingTop: 40, paddingBottom: spacing.lg },
  // Paper Coach E: Steve, 22 to his line, 36 to the cards; the line 32 in.
  steveBlock: { alignItems: "center", gap: 22, paddingHorizontal: 8, marginBottom: 36 },
  steve: { alignSelf: "stretch", height: STEVE_SIZE },
  said: {
    fontFamily: fonts.uiMedium,
    fontSize: 24,
    lineHeight: 31,
    letterSpacing: -0.36,
    color: color.text,
    textAlign: "center",
  },
  dimmed: { opacity: 0.45 },
  report: { gap: 6 },
  captionRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 4 },
  captionRule: { flex: 1, height: 1, backgroundColor: color.divider },
  reportApps: { alignSelf: "stretch" },
  recovered: { alignSelf: "stretch", marginTop: 36 },
});

export default HomeScreen;
