import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View, StatusBar, Image, ImageBackground, Pressable, useWindowDimensions } from "react-native";
import { ResizeMode, Video } from "expo-av";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation, NavigationProp } from "@react-navigation/native";
import { Line } from "../../components/ink/line";
import Backdrop from "../../components/ink/backdrop";
import Lockup, { LOCKUP_SUN } from "../../components/ink/lockup";
import { MAX_BOX, MaxDisc, MaxGlow } from "../coach/max";
import { DEBUG_HANDOVER, LAYOUT } from "../coach/coach-take";
import Caption from "../../components/ink/caption";
import { track } from "../../services/analytics";
import { color, grain, shade, spacing } from "../../theme/tokens";

/**
 * TEST (owner, 10 Nov 2026): a film behind the opener instead of the still
 * sun, to judge it on the phone. Muted, looping, under the shade, vignette
 * and grain. Set to false to go back to the sun.
 */
const OPENER_FILM = true;

/**
 * The coach's opening (Paper 07, "Coach D", owner 20 Nov 2026): "Tap to
 * start" opens Max, who asks for Screen Time and shows the week, then hands
 * over to the pledge steps without their mirror. False goes straight to the
 * pledge steps, mirror first, as before.
 */
const COACH_OPENING = true;
/** How long the sun takes from the logo to the centre. */
const FLIGHT_MS = 1100;
const FILM = require("../../../assets/video/opener-dive.mp4");
const VIGNETTE = require("../../../assets/glow/vignette.png");
const GRAIN = require("../../../assets/textures/grain.png");

/**
 * The way into Pledge (v2 "last light", Paper "A1 Opener"): a film, "Reclaim
 * your life." and a pulsing "Tap to start" at the bottom; the whole screen
 * is the button. No account and
 * no sign-in buttons here (owner, 10 Nov 2026): the pledge steps ask for an
 * account just before the card, and that step also signs returning users in.
 * The `initial` prop of the old Login/Register routes is ignored.
 */
const Onboarding: React.FC<{ initial?: string }> = () => {
  const navigation = useNavigation<NavigationProp<any>>();
  const insets = useSafeAreaInsets();

  // "Tap to start" breathes: fades down and back, 1.4 s each way, forever.
  // Reanimated follows Reduce Motion, which leaves it still.
  const pulse = useSharedValue(1);
  useEffect(() => {
    track("opener_state_viewed", { state: "start" });
    pulse.value = withRepeat(withTiming(0.3, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  // The sun leaves the logo and becomes Max (owner, 20 Nov 2026): on tap,
  // everything else fades, the logo's sun glides to the centre and grows
  // into the coach, who then starts talking on the next screen, which
  // opens without a transition with Max already in that spot.
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const lockupRef = useRef<View>(null);
  const [flight, setFlight] = useState<{ x: number; y: number; r: number } | null>(null);
  const fade = useSharedValue(1);
  const fly = useSharedValue(0);
  const glow = useSharedValue(0);

  // TEMP: DEBUG_HANDOVER opens the coach by itself.
  useEffect(() => {
    if (DEBUG_HANDOVER) setTimeout(() => navigation.navigate("Coach"), 1500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back from the coach: the opener as it was.
  useFocusEffect(
    useCallback(() => {
      fade.value = 1;
      fly.value = 0;
      glow.value = 0;
      setFlight(null);
    }, [fade, fly, glow])
  );

  const start = () => {
    track("opener_started");
    if (!COACH_OPENING) {
      navigation.navigate("Instructions");
      return;
    }
    if (flight) return;
    if (reduceMotion || !lockupRef.current) {
      navigation.navigate("Coach");
      return;
    }
    lockupRef.current.measureInWindow((lx, ly, lw, lh) => {
      const k = lw / LOCKUP_SUN.viewWidth;
      setFlight({ x: lx + LOCKUP_SUN.cx * k, y: ly + LOCKUP_SUN.cy * (lh / LOCKUP_SUN.viewHeight), r: LOCKUP_SUN.r * k });
      fade.value = withTiming(0, { duration: 700, easing: Easing.out(Easing.quad) });
      fly.value = withDelay(180, withTiming(1, { duration: FLIGHT_MS, easing: Easing.inOut(Easing.cubic) }));
      glow.value = withDelay(180 + FLIGHT_MS * 0.45, withTiming(1, { duration: FLIGHT_MS * 0.7 }));
      setTimeout(() => navigation.navigate("Coach", { fromLogo: true }), 180 + FLIGHT_MS + 120);
    });
  };

  const contentStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const flightStyle = useAnimatedStyle(() => {
    if (!flight) return { opacity: 0 };
    const p = fly.value;
    // Across a little faster than down, so it arcs out of the logo.
    const px = 1 - Math.pow(1 - p, 1.6);
    const toX = width / 2;
    const toY = height * LAYOUT.sunY;
    const s0 = (flight.r * 2) / LAYOUT.sunSize;
    return {
      opacity: 1,
      transform: [
        { translateX: flight.x + (toX - flight.x) * px - MAX_BOX / 2 },
        { translateY: flight.y + (toY - flight.y) * p - MAX_BOX / 2 },
        { scale: s0 + (1 - s0) * p },
      ] as any,
    };
  });
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      {/* Everything but the sun fades as it leaves the logo. */}
      <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, contentStyle]}>
      {OPENER_FILM ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Video source={FILM} style={StyleSheet.absoluteFill} resizeMode={ResizeMode.COVER} shouldPlay isLooping isMuted />
          <LinearGradient colors={shade.colors} locations={shade.locations} style={StyleSheet.absoluteFill} />
          <Image source={VIGNETTE} style={styles.fill} resizeMode="stretch" />
          <ImageBackground source={GRAIN} resizeMode="repeat" style={[styles.fill, { opacity: grain.brand }]} />
        </View>
      ) : (
        <Backdrop variant="brand" />
      )}
      {/* The whole screen starts, not only the word. */}
      <Pressable
        onPress={start}
        style={StyleSheet.absoluteFill}
        accessibilityRole="button"
        accessibilityLabel="Tap to start"
      />

      <View pointerEvents="box-none" style={[styles.inner, { paddingTop: insets.top + 12, paddingBottom: Math.max(insets.bottom - 34, 0) + 40 }]}>
        <View style={styles.header} pointerEvents="none">
          <View ref={lockupRef} collapsable={false}>
            <Lockup sun={!flight} />
          </View>
          <Caption tint={color.text} style={styles.headerCaption}>
            The world awaits
          </Caption>
        </View>

        <View pointerEvents="box-none" style={styles.block}>
          <View pointerEvents="none">
            <Line size="hero" text={"Reclaim\nyour life."} />
          </View>
          <Animated.View pointerEvents="none" style={[styles.start, pulseStyle]}>
            <Caption tint={color.text}>Tap to start</Caption>
          </Animated.View>
        </View>
      </View>
      </Animated.View>

      {/* The logo's sun on its way to becoming Max. */}
      {flight && (
        <Animated.View pointerEvents="none" style={[styles.flight, flightStyle]}>
          <MaxGlow style={glowStyle} />
          <MaxDisc />
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: color.bg },
  flight: { position: "absolute", left: 0, top: 0, width: MAX_BOX, height: MAX_BOX },
  fill: { ...StyleSheet.absoluteFillObject, width: undefined, height: undefined },
  inner: { flex: 1, paddingHorizontal: spacing.lg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  headerCaption: { paddingTop: 11, opacity: 0.82 },
  // Pinned to the bottom, 40 from the screen edge of a phone with a 34 pt
  // home indicator (Paper "A1").
  block: { flex: 1, justifyContent: "flex-end" },
  // Bottom centre, apart from the headline: the screen's one instruction (owner, 10 Nov 2026).
  start: { marginTop: 88, alignSelf: "center" },
});

export default Onboarding;
