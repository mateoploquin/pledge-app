import React, { useCallback, useEffect, useRef, useState } from "react";
import { rememberWhen } from "../../services/steve-memory";
import {
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import * as Device from "expo-device";
import { AuthorizationStatus, getAuthorizationStatus, requestAuthorization } from "react-native-device-activity";
import { CoachTake, isActivityReportAvailable } from "../../../modules/pledge-activity-report";
import PillButton from "../../components/ink/pill-button";
import PressableScale from "../../components/buttons/pressable-scale";
import { track } from "../../services/analytics";
import { haptics } from "../../utils/haptics";
import { color, fonts } from "../../theme/tokens";
import Backdrop from "../../components/ink/backdrop";
import Max from "./max";
import { ASK, DEBUG_HANDOVER, FIRST_QUESTION, HELLO, LAYOUT, REPORT_START_MS, TAKE_MS, WHEN_ANSWERS } from "./coach-take";


type Phase = "hello" | "ask" | "asking" | "reading" | "film" | "handback" | "question" | "denied";

/**
 * The coach's opening (Paper 07, "Coach D · Max, one continuous take",
 * owner 20 Nov 2026): one take, no screens. Max, the sun, says hello a line
 * at a time and asks for Screen Time; Apple's prompt; the sun folds into
 * three dots while it reads; the report extension spreads the dots into the
 * week and a life (the only place the real numbers can be drawn); the dots
 * gather back into the sun, which asks the first question. Then the pledge
 * steps, without the old mirror.
 */
const CoachScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  // Came straight from the opener's logo: Max is already lit, in place.
  const fromLogo = !!useRoute<any>().params?.fromLogo;
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [phase, setPhase] = useState<Phase>("hello");
  const [lines, setLines] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const later = useCallback((ms: number, f: () => void) => {
    timers.current.push(setTimeout(f, ms));
  }, []);
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const say = useCallback((text: string) => setLines((l) => [...l, text]), []);

  // Hello: one line at a time, then the ask.
  useEffect(() => {
    track("coach_viewed");
    if (DEBUG_HANDOVER) {
      later(300, () => setPhase("reading"));
      later(2000, () => setPhase("film"));
      return;
    }
    HELLO.forEach((l) => later(l.at, () => say(l.text)));
    later(ASK.at, () => {
      say(ASK.text);
      setPhase("ask");
    });
  }, [later, say]);

  /** A tap during hello skips to the ask; it never waits for a button. */
  const skip = () => {
    if (phase !== "hello") return;
    clearTimers();
    setLines([HELLO[HELLO.length - 1].text, ASK.text]);
    setPhase("ask");
  };

  const filmPlays = isActivityReportAvailable() && Device.isDevice;
  // The simulator plays the same take from the app, on a made-up week
  // (owner, 21 Nov 2026: "see the entire animation from the simulator").
  const filmPreview = !Device.isDevice;

  /** Sure, take a look: Apple's prompt, then the reading and the film. */
  const takeALook = async () => {
    setPhase("asking");
    try {
      await requestAuthorization();
    } catch (e) {
      console.warn("Screen Time authorization failed:", e);
    }
    const status = getAuthorizationStatus();
    // The simulator has no Screen Time: carry on as if allowed, to see the take.
    const approved = status === AuthorizationStatus.approved || !Device.isDevice;
    track("screen_time_authorization", { step: "coach", approved, status });
    if (!approved) {
      say("No worries. I can't really help without it though. It's in Settings whenever you're ready.");
      setPhase("denied");
      return;
    }
    haptics.success();
    say("Okay, let's see…");
    setPhase("reading");
    if (!filmPlays && !filmPreview) {
      // No extension in this build (or the simulator): straight to the question.
      later(2200, () => setPhase("question"));
      return;
    }
    later(1700, () => setPhase("film"));
  };

  // The film: the extension plays its take; when it's over its last frame is
  // the sun, where the app's sun comes back in before the report goes.
  const [reportMounted, setReportMounted] = useState(false);
  useEffect(() => {
    if (phase !== "film") return;
    setReportMounted(true);
    track("coach_take_started");
    // The film ends on the sun. The app's sun comes up exactly on top of it,
    // the film goes from underneath, and only then does the sun move up for
    // the question (owner, 23 Nov 2026: one Steve throughout, never two).
    later(TAKE_MS + REPORT_START_MS, () => setPhase("handback"));
    later(TAKE_MS + REPORT_START_MS + 450, () => setReportMounted(false));
    later(TAKE_MS + REPORT_START_MS + 500, () => setPhase("question"));
  }, [phase, later]);

  const finish = (when: string, source: "chip" | "own_words") => {
    Keyboard.dismiss();
    // Only which chip, never the user's own words.
    track("coach_when_answered", { answer: source === "chip" ? when : "own_words" });
    haptics.press();
    rememberWhen(when);
    navigation.replace("Instructions", { coached: true, when });
  };

  const sunY = height * (phase === "question" ? LAYOUT.askSunY : LAYOUT.sunY);
  const maxMode = phase === "reading" ? "dots" : phase === "film" ? "gone" : "sun";
  // On the hand-back the sun is still at the film's spot; it moves up after.
  // The app's lines step aside while the extension speaks.
  const linesShown = phase !== "film" && phase !== "question";

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      {/* The app's own ground, the same as the pledge steps (owner, 20 Nov 2026: keep it exactly as is). */}
      {fromLogo ? (
        // The opener faded to bare ground; the usual ground comes up behind Max.
        <Animated.View entering={FadeIn.duration(1200)} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Backdrop variant="empty" />
        </Animated.View>
      ) : (
        <Backdrop variant="empty" />
      )}

      <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessible={false} />

      {reportMounted && (
        <Animated.View
          pointerEvents="none"
          entering={FadeIn.duration(300)}
          // Its last frame is the app's sun, already on top: no fade needed.
          exiting={FadeOut.duration(60)}
          style={StyleSheet.absoluteFill}
        >
          <CoachTake style={StyleSheet.absoluteFill} preview={filmPreview} />
        </Animated.View>
      )}

      <Max
        mode={maxMode}
        cx={width / 2}
        cy={sunY}
        scale={phase === "question" ? LAYOUT.askSunScale : 1}
        pulseKey={lines.length}
        awake={fromLogo}
      />

      {linesShown && <Lines lines={lines} top={height * LAYOUT.sunY + LAYOUT.linesBelowSun} />}

      {phase === "question" && (
        <KeyboardAvoidingView behavior="padding" style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Animated.View
            entering={FadeIn.delay(500).duration(600)}
            style={[styles.question, { top: height * LAYOUT.askSunY + 70 }]}
          >
            <Text style={styles.questionText}>{FIRST_QUESTION}</Text>
            <View style={styles.chips}>
              {WHEN_ANSWERS.map((a) => (
                <PressableScale
                  key={a}
                  onPress={() => finish(a, "chip")}
                  scaleTo={0.96}
                  haptic="tap"
                  accessibilityRole="button"
                  accessibilityLabel={a}
                  style={styles.chip}
                >
                  <Text style={styles.chipText}>{a}</Text>
                </PressableScale>
              ))}
            </View>
          </Animated.View>
          <View style={{ flex: 1 }} pointerEvents="none" />
          <Animated.View
            entering={FadeIn.delay(900).duration(600)}
            style={[styles.inputRow, { marginBottom: Math.max(insets.bottom, 16) + 8 }]}
          >
            <TextInput
              value={answer}
              onChangeText={setAnswer}
              placeholder="Or say it your way…"
              placeholderTextColor={color.textTertiary}
              style={styles.input}
              returnKeyType="send"
              onSubmitEditing={() => answer.trim() && finish(answer.trim(), "own_words")}
              keyboardAppearance="dark"
            />
            {answer.trim().length > 0 && (
              <PressableScale
                onPress={() => finish(answer.trim(), "own_words")}
                scaleTo={0.92}
                accessibilityRole="button"
                accessibilityLabel="Send"
                style={styles.send}
              >
                <Text style={styles.sendText}>↑</Text>
              </PressableScale>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      )}

      {(phase === "ask" || phase === "asking" || phase === "denied") && (
        <Animated.View
          entering={FadeIn.delay(phase === "ask" ? 600 : 0).duration(500)}
          style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}
        >
          {phase === "denied" ? (
            <>
              <PillButton text="Open Settings" onPress={() => Linking.openSettings()} />
              <PillButton text="Try again" tone="quiet" onPress={takeALook} />
            </>
          ) : (
            <PillButton text="Sure, take a look" onPress={takeALook} busy={phase === "asking"} />
          )}
        </Animated.View>
      )}
    </View>
  );
};

/**
 * The lines: one at a time. The one before drifts up and fades out
 * completely, then the newest fades in where the lines start (owner, 20 Nov
 * 2026: no ghost of the last line lingering against the new one).
 */
const Lines: React.FC<{ lines: string[]; top: number }> = ({ lines, top }) => {
  const from = Math.max(0, lines.length - 2);
  return (
    <View pointerEvents="none" style={[styles.lines, { top }]}>
      {lines.slice(from).map((text, i) => (
        <SpokenLine key={from + i} text={text} ghost={from + i < lines.length - 1} />
      ))}
    </View>
  );
};

const SpokenLine: React.FC<{ text: string; ghost: boolean }> = ({ text, ghost }) => {
  const appear = useSharedValue(0);
  const g = useSharedValue(ghost ? 1 : 0);
  useEffect(() => {
    // Waits for the line before to be gone.
    appear.value = withDelay(320, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    g.value = withTiming(ghost ? 1 : 0, { duration: 340, easing: Easing.in(Easing.quad) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghost]);
  const style = useAnimatedStyle(() => ({
    opacity: appear.value * (1 - g.value),
    transform: [{ translateY: (1 - appear.value) * 10 - 18 * g.value }] as any,
  }));
  // A *word* in a line is said with emphasis (owner, 20 Nov 2026: "signal").
  const parts = text.split(/\*([^*]+)\*/);
  if (parts.length === 1) {
    return (
      <Animated.Text style={[styles.line, style]} accessibilityLiveRegion="polite">
        {text}
      </Animated.Text>
    );
  }
  // Word by word in a centred, wrapping row, so the stressed word can move on its own.
  const plain = text.replace(/\*/g, "");
  return (
    <Animated.View
      style={[styles.line, styles.lineRow, style]}
      accessible
      accessibilityLabel={plain}
      accessibilityLiveRegion="polite"
    >
      {parts.flatMap((part, i) =>
        i % 2 === 1
          ? [<TunedWord key={`e${i}`} word={part} />]
          : part
              .split(/(\s+)/)
              .filter((w) => w.trim().length > 0)
              .map((w, j) => (
                <Text key={`${i}-${j}`} style={styles.lineWord}>
                  {/^[.,!?…]/.test(w) ? w : `${w} `}
                </Text>
              ))
      )}
    </Animated.View>
  );
};

/**
 * A stressed word: Steve underlines it as he says it (owner, 20 Nov 2026,
 * after a flickering orange version was off brand). A thin ivory line
 * draws itself under the word, left to right, once the line has arrived.
 */
const TunedWord: React.FC<{ word: string }> = ({ word }) => {
  const [width, setWidth] = useState(0);
  const draw = useSharedValue(0);
  useEffect(() => {
    // After the line has faded in (320 + 500 ms) and a beat.
    draw.value = withDelay(1100, withTiming(1, { duration: 650, easing: Easing.inOut(Easing.cubic) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const lineStyle = useAnimatedStyle(() => ({ width: width * draw.value }));
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Text style={styles.lineWord}>{word}</Text>
      <Animated.View style={[styles.underline, lineStyle]} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: color.bg },
  lines: { position: "absolute", left: 24, right: 24, alignItems: "center" },
  lineRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center" },
  lineWord: {
    fontFamily: fonts.uiMedium,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
    color: color.text,
  },
  // Under the word's baseline, ivory, thin: a pen line, not a link.
  underline: { position: "absolute", left: 0, bottom: 2, height: 2, borderRadius: 1, backgroundColor: color.text },
  line: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    fontFamily: fonts.uiMedium,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
    color: color.text,
    textAlign: "center",
  },
  footer: { position: "absolute", left: 24, right: 24, bottom: 0, gap: 4 },
  question: { position: "absolute", left: 24, right: 24 },
  questionText: { fontFamily: fonts.uiMedium, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: color.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingTop: 20 },
  chip: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: color.divider,
    justifyContent: "center",
  },
  chipText: { fontFamily: fonts.ui, fontSize: 16, color: color.textSecondary },
  inputRow: {
    marginHorizontal: 16,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(48,27,23,0.9)",
    borderWidth: 1,
    borderColor: "rgba(248,240,230,0.14)",
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 20,
    paddingRight: 6,
  },
  input: { flex: 1, fontFamily: fonts.ui, fontSize: 16, color: color.text, height: 52 },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: color.solar,
    alignItems: "center",
    justifyContent: "center",
  },
  sendText: { fontFamily: fonts.uiSemibold, fontSize: 18, color: color.text },
});

export default CoachScreen;
