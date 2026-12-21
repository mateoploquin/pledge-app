import React, { useEffect, useRef } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { DEBUG_HANDOVER, LAYOUT } from "./coach-take";

const BOX = 240;
/** How long the dots stay under the film's own before letting go; the film
 * holds its dots still for a second (Take.dotsRun in CoachTake.swift). */
const HOLD_UNDER_FILM_MS = 1000;

/**
 * Max, the coach: the logo's sun, one flat ivory disc with a quiet warm
 * halo (owner, 20 Nov 2026: option B over a lit ball). It breathes,
 * pulses once on each line it says, folds into three "typing" dots while it
 * reads, and drifts up small for the questions. Drawn to match the sun and
 * dots the report extension draws (CoachTake.swift), point for point.
 */
const Max: React.FC<{
  /** "sun" talking, "dots" reading, "gone" while the extension draws. */
  mode: "sun" | "dots" | "gone";
  /** The sun's centre on screen. */
  cx: number;
  cy: number;
  scale?: number;
  /** Changes on every new line: the sun pulses. */
  pulseKey?: number;
  /** Arrived from the logo already lit: no waking up. */
  awake?: boolean;
}> = ({ mode, cx, cy, scale = 1, pulseKey, awake = false }) => {
  const reduceMotion = useReducedMotion();
  const fold = useSharedValue(mode === "dots" ? 1 : 0);
  const shown = useSharedValue(mode === "gone" ? 0 : 1);
  const breathe = useSharedValue(1);
  const pulse = useSharedValue(1);
  const x = useSharedValue(cx);
  const y = useSharedValue(cy);
  const s = useSharedValue(scale);
  const bounce = [useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const prevMode = useRef(mode);
  // Wakes up: from a dim ember to full light.
  const wake = useSharedValue(reduceMotion || awake ? 1 : 0.15);

  useEffect(() => {
    wake.value = withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) });
    if (reduceMotion) return;
    breathe.value = withRepeat(withTiming(1.04, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (reduceMotion || pulseKey === undefined) return;
    pulse.value = withSequence(withTiming(1.09, { duration: 220 }), withTiming(1, { duration: 520 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulseKey]);

  useEffect(() => {
    const d = reduceMotion ? 0 : 700;
    // "gone": the film has taken over. The dots stay dots (never back to the
    // sun), still, exactly where the film draws its own, then let go once
    // the film is surely up (owner, 23 Nov 2026: no lag, no ghost).
    // Back from the film the sun is simply there, whole, on top of the film's
    // own: no growing out of the dots.
    const fromFilm = prevMode.current === "gone" && mode === "sun";
    prevMode.current = mode;
    fold.value = fromFilm
      ? 0
      : withTiming(mode === "sun" ? 0 : 1, { duration: d, easing: Easing.inOut(Easing.cubic) });
    shown.value =
      mode === "gone"
        ? withDelay(reduceMotion ? 0 : HOLD_UNDER_FILM_MS, withTiming(0, { duration: reduceMotion ? 0 : 200 }))
        : withTiming(1, { duration: reduceMotion ? 0 : 400 });
    bounce.forEach((b, i) => {
      b.value =
        mode === "dots" && !reduceMotion
          ? withDelay(
              700 + i * 140,
              withRepeat(
                withSequence(
                  withTiming(-6, { duration: 260, easing: Easing.out(Easing.quad) }),
                  withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) }),
                  withTiming(0, { duration: 420 })
                ),
                -1
              )
            )
          : withTiming(0, { duration: 200 });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    const cfg = { duration: reduceMotion ? 0 : 900, easing: Easing.inOut(Easing.cubic) };
    x.value = withTiming(cx, cfg);
    y.value = withTiming(cy, cfg);
    s.value = withTiming(scale, cfg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cx, cy, scale]);

  const box = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateX: x.value - BOX / 2 }, { translateY: y.value - BOX / 2 }, { scale: s.value }] as any,
  }));
  const sun = useAnimatedStyle(() => ({
    opacity: (1 - fold.value) * wake.value,
    transform: [{ scale: (1 - 0.75 * fold.value) * breathe.value * pulse.value * (0.85 + 0.15 * wake.value) }],
  }));
  const dotStyles = [useDot(fold, bounce[0], -1), useDot(fold, bounce[1], 0), useDot(fold, bounce[2], 1)];

  return (
    <Animated.View pointerEvents="none" style={[styles.box, box]}>
      <Animated.View style={[StyleSheet.absoluteFill, sun]}>
        <MaxGlow />
        <MaxDisc />
      </Animated.View>
      {dotStyles.map((st, i) => (
        <Animated.View key={i} style={[styles.dot, st]} />
      ))}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  box: { position: "absolute", top: 0, left: 0, width: BOX, height: BOX, alignItems: "center", justifyContent: "center" },
  dot: {
    position: "absolute",
    width: LAYOUT.dotSize,
    height: LAYOUT.dotSize,
    borderRadius: LAYOUT.dotSize / 2,
    backgroundColor: DEBUG_HANDOVER ? "#FF0000" : "#F8F0E6",
    shadowColor: "#FFE3C4",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
});

/** Max's halo, BOX wide. Same stops as drawSun in CoachTake.swift. */
export const MaxGlow: React.FC<{ style?: any }> = ({ style }) => (
  <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
    <Svg width={BOX} height={BOX}>
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0.3" stopColor="#FFE3C4" stopOpacity={0.3} />
          <Stop offset="0.5" stopColor="#ED602A" stopOpacity={0.14} />
          <Stop offset="0.78" stopColor="#ED602A" stopOpacity={0.04} />
          <Stop offset="1" stopColor="#ED602A" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={BOX / 2} cy={BOX / 2} r={BOX / 2} fill="url(#glow)" />
    </Svg>
  </Animated.View>
);

/** Max's body: the logo's sun, a flat ivory disc, centred in BOX. */
export const MaxDisc: React.FC = () => (
  <Svg width={BOX} height={BOX} style={StyleSheet.absoluteFill}>
    <Circle cx={BOX / 2} cy={BOX / 2} r={LAYOUT.sunSize / 2} fill={DEBUG_HANDOVER ? "#FF0000" : "#F8F0E6"} />
  </Svg>
);
export const MAX_BOX = BOX;

/** One of the three dots: rolls out from the sun's centre, k steps sideways. */
function useDot(fold: SharedValue<number>, bounce: SharedValue<number>, k: number) {
  return useAnimatedStyle(() => ({
    opacity: fold.value,
    transform: [
      { translateX: k * LAYOUT.dotStep * fold.value },
      { translateY: bounce.value },
      { scale: 0.4 + 0.6 * fold.value },
    ] as any,
  }));
}

export default Max;
