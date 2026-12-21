import React, { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import InkScreen from "../../components/ink/ink-screen";
import PillButton from "../../components/ink/pill-button";
import PressableScale from "../../components/buttons/pressable-scale";
import Max from "../coach/max";
import SteveSays, { sayDuration } from "../coach/steve-says";
import { LAYOUT } from "../coach/coach-take";
import { SteveAction, SteveTurn, talkToSteve } from "../../services/steve-api";
import { track } from "../../services/analytics";
import { VoiceAction, useSteveVoice } from "../../services/steve-voice";
import Svg, { Path, Rect } from "react-native-svg";
import { haptics } from "../../utils/haptics";
import { color, fonts } from "../../theme/tokens";

const OPENING = "Hey. What's up?";
const OFFLINE = "Hmm, I can't talk right now. Try me again in a bit?";
/** What the user can do on each offer Steve makes. */
const ACTION_BUTTON: Record<Exclude<SteveAction, "none">, string> = {
  make_plan: "Let's do it",
  break: "Take a break",
  past_pledges: "Show me",
};

/**
 * Talking to Steve, from Home's bar (Paper Coach E; owner, 23 Nov 2026:
 * "embed the model"). He sits where he sits in every conversation; what he
 * says streams in under him, the user's last words quietly above it. While
 * he thinks he folds into his three dots. Each message goes to the backend
 * (POST /steve/chat), which asks the model; the key never reaches the app.
 * When he offers something Pledge can do, a button does it.
 */
const SteveScreen: React.FC<any> = ({ navigation, route }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pledgeIds: string[] = route?.params?.pledgeIds ?? [];
  const [turns, setTurns] = useState<SteveTurn[]>([]);
  const [action, setAction] = useState<SteveAction>("none");
  const [thinking, setThinking] = useState(false);
  const [draft, setDraft] = useState("");
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    []
  );

  const said = [...turns].reverse().find((t) => t.role === "assistant")?.content ?? OPENING;
  const lastUser = [...turns].reverse().find((t) => t.role === "user")?.content;

  const send = async (text: string) => {
    const words = text.trim();
    if (!words || thinking) return;
    Keyboard.dismiss();
    haptics.tap();
    setDraft("");
    setAction("none");
    // The opening line counts as Steve's first turn.
    const history: SteveTurn[] = [
      ...(turns.length ? turns : [{ role: "assistant" as const, content: OPENING }]),
      { role: "user", content: words },
    ];
    setTurns(history);
    setThinking(true);
    track("steve_message", { turn: history.length });
    try {
      const { reply, action: next } = await talkToSteve(history);
      if (!alive.current) return;
      setTurns([...history, { role: "assistant", content: reply }]);
      setAction(next);
    } catch (e: any) {
      if (!alive.current) return;
      const fromServer = e?.response?.data?.error;
      setTurns([...history, { role: "assistant", content: typeof fromServer === "string" ? fromServer : OFFLINE }]);
    } finally {
      if (alive.current) setThinking(false);
    }
  };

  const act = (a: SteveAction) => {
    track("steve_choice", { choice: a });
    if (a === "make_plan") navigation.replace("Instructions", { talk: true });
    else if (a === "past_pledges") navigation.replace("PastPledges");
    else if (a === "break") {
      if (pledgeIds.length === 1) navigation.replace("PledgeDetail", { id: pledgeIds[0] });
      else navigation.goBack(); // Several: the break is on each pledge, on Home.
    }
  };

  // Out loud, both ways at once (src/services/steve-voice.ts).
  const voice = useSteveVoice((a: VoiceAction) => act(a === "take_break" ? "break" : a));
  const live = voice.state !== "idle";
  // While he talks, the sun pulses with his words.
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!voice.speaking) return;
    const t = setInterval(() => setBeat((b) => b + 1), 520);
    return () => clearInterval(t);
  }, [voice.speaking]);

  // Before anything is said: a few ways to start, sent as words.
  const starters = [
    pledgeIds.length ? "I want a new plan" : "Help me make a plan",
    ...(pledgeIds.length ? ["I need a break"] : []),
    "How am I doing?",
  ];

  const top = Math.max(8, height * LAYOUT.askSunY + 70 - (insets.top + 8 + 44));
  const replies = turns.filter((t) => t.role === "assistant").length;

  return (
    <InkScreen
      onBack={() => navigation.goBack()}
      backLabel="Back"
      overlay={
        <>
          <Max
            mode={thinking || voice.state === "connecting" ? "dots" : "sun"}
            cx={width / 2}
            cy={height * LAYOUT.askSunY}
            scale={live ? LAYOUT.askSunScale * 1.25 : LAYOUT.askSunScale}
            pulseKey={replies + beat}
            awake
          />
          <KeyboardAvoidingView behavior="padding" style={StyleSheet.absoluteFill} pointerEvents="box-none">
            <View style={{ flex: 1 }} pointerEvents="none" />
            {live ? (
              <Animated.View
                key="call"
                entering={FadeIn.duration(300)}
                style={[styles.callRow, { marginBottom: Math.max(insets.bottom, 16) + 8 }]}
              >
                <Text style={styles.callState}>
                  {voice.state === "connecting"
                    ? "Calling Steve…"
                    : voice.state === "error"
                    ? "Couldn't reach Steve"
                    : voice.hearing
                    ? "Listening…"
                    : voice.speaking
                    ? "Steve is talking. Jump in anytime."
                    : "Your turn"}
                </Text>
                <PressableScale
                  onPress={voice.stop}
                  scaleTo={0.94}
                  haptic="tap"
                  accessibilityRole="button"
                  accessibilityLabel="End the conversation"
                  style={styles.end}
                >
                  <Text style={styles.endText}>End</Text>
                </PressableScale>
              </Animated.View>
            ) : (
            <Animated.View
              key="type"
              entering={FadeIn.delay(600).duration(500)}
              style={[styles.inputRow, { marginBottom: Math.max(insets.bottom, 16) + 8 }]}
            >
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Talk to Steve…"
                placeholderTextColor={color.textTertiary}
                style={styles.input}
                returnKeyType="send"
                onSubmitEditing={() => send(draft)}
                keyboardAppearance="dark"
                editable={!thinking}
                maxLength={500}
              />
              {draft.trim().length > 0 ? (
                <PressableScale
                  onPress={() => send(draft)}
                  scaleTo={0.92}
                  accessibilityRole="button"
                  accessibilityLabel="Send"
                  style={styles.send}
                >
                  <Text style={styles.sendText}>↑</Text>
                </PressableScale>
              ) : (
                <PressableScale
                  onPress={() => {
                    Keyboard.dismiss();
                    voice.start();
                  }}
                  scaleTo={0.92}
                  haptic="press"
                  accessibilityRole="button"
                  accessibilityLabel="Talk to Steve out loud"
                  style={styles.send}
                >
                  <MicIcon />
                </PressableScale>
              )}
            </Animated.View>
            )}
          </KeyboardAvoidingView>
        </>
      }
    >
      {live ? (
      <View style={[styles.body, { marginTop: top + 24 }]}>
        {!!voice.userText && (
          <Text style={styles.you} numberOfLines={2}>
            {voice.userText}
          </Text>
        )}
        <Text style={styles.spoken} accessibilityLiveRegion="polite">
          {voice.state === "error" ? voice.error : voice.steveText}
        </Text>
      </View>
      ) : (
      <View style={[styles.body, { marginTop: top }]}>
        {lastUser && (
          <Animated.Text key={`you-${turns.length}`} entering={FadeIn.duration(300)} style={styles.you} numberOfLines={2}>
            {lastUser}
          </Animated.Text>
        )}
        {!thinking && <SteveSays key={`say-${replies}`} text={said} conversational />}

        {!thinking && turns.length === 0 && (
          <Animated.View entering={FadeIn.delay(sayDuration(OPENING)).duration(400)} style={styles.chips}>
            {starters.map((s) => (
              <PressableScale
                key={s}
                onPress={() => send(s)}
                scaleTo={0.96}
                haptic="tap"
                accessibilityRole="button"
                accessibilityLabel={s}
                style={styles.chip}
              >
                <Text style={styles.chipText}>{s}</Text>
              </PressableScale>
            ))}
          </Animated.View>
        )}

        {!thinking && action !== "none" && (
          <Animated.View
            entering={FadeIn.delay(sayDuration(said)).duration(400)}
            exiting={FadeOut.duration(200)}
            style={styles.offer}
          >
            <PillButton text={ACTION_BUTTON[action]} onPress={() => act(action)} />
          </Animated.View>
        )}
      </View>
      )}
    </InkScreen>
  );
};

const MicIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24">
    <Rect x={9} y={3} width={6} height={12} rx={3} fill={color.text} />
    <Path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke={color.text} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

const styles = StyleSheet.create({
  spoken: { fontFamily: fonts.uiMedium, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: color.text },
  callRow: {
    marginHorizontal: 16,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(48,27,23,0.9)",
    borderWidth: 1,
    borderColor: "rgba(248,240,230,0.14)",
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 20,
    paddingRight: 8,
  },
  callState: { flex: 1, fontFamily: fonts.ui, fontSize: 16, color: color.textSecondary },
  end: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: color.text,
    alignItems: "center",
    justifyContent: "center",
  },
  endText: { fontFamily: fonts.uiSemibold, fontSize: 15, color: color.onAction ?? "#241310" },
  body: { flex: 1 },
  you: {
    fontFamily: fonts.ui,
    fontSize: 16,
    lineHeight: 22,
    color: color.textTertiary,
    marginBottom: 14,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingTop: 24 },
  chip: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: color.divider,
    justifyContent: "center",
  },
  chipText: { fontFamily: fonts.ui, fontSize: 16, color: color.textSecondary },
  offer: { marginTop: 28 },
  // The coach's "own words" field (src/screens/coach).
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

export default SteveScreen;
