import React, { useEffect, useState } from "react";
import { StyleSheet, View, StyleProp, ViewStyle } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { color, fonts, type } from "../../theme/tokens";

const WORD_MS = 70;
const FIRST_WORD_MS = 180;
/** How long a reaction stays once it has been said, before the question. */
const REACTION_HOLD_MS = 1500;
const REACTION_OUT_MS = 340;

/** When a reaction (if any) and the question are fully said, in ms. */
export function sayDuration(text: string, before?: string): number {
  const words = (s: string) => s.split(" ").length;
  const reaction = before ? FIRST_WORD_MS + words(before) * WORD_MS + REACTION_HOLD_MS + REACTION_OUT_MS : 0;
  return reaction + FIRST_WORD_MS + words(text) * WORD_MS + 320;
}

/** Words in a wrapping row, each fading in after the last, read out as one sentence. */
const Streamed: React.FC<{ text: string; textStyle: any; header?: boolean }> = ({ text, textStyle, header }) => {
  const words = text.split(" ");
  return (
    <View
      accessible
      accessibilityRole={header ? "header" : "text"}
      accessibilityLabel={text}
      style={styles.words}
    >
      {words.map((w, i) => (
        <Animated.Text
          key={`${i}-${w}`}
          entering={FadeIn.delay(FIRST_WORD_MS + i * WORD_MS).duration(320)}
          style={textStyle}
        >
          {i < words.length - 1 ? `${w} ` : w}
        </Animated.Text>
      ))}
    </View>
  );
};

/**
 * Steve asking, on a step of the pledge (owner, 20 Nov 2026: "the rest of
 * the onboarding AI style"), the question arriving word by word, like a
 * reply being written. The step's own background stays as it was.
 *
 * `conversational` (owner, 23 Nov 2026): the steps go on from the coach's
 * screen as one conversation. Steve himself stays put above (the step
 * screen draws him where the coach left him), so there's no small sun
 * here; he first says something back to the last answer (`before`), which
 * drifts away like his opening lines, then asks, in the coach's own type.
 */
const SteveSays: React.FC<{
  text: string;
  before?: string;
  conversational?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ text, before, conversational = false, style }) => {
  const [asking, setAsking] = useState(!before);
  useEffect(() => {
    if (!before) return;
    const words = before.split(" ").length;
    const t = setTimeout(() => setAsking(true), FIRST_WORD_MS + words * WORD_MS + REACTION_HOLD_MS);
    return () => clearTimeout(t);
  }, [before]);

  const textStyle = conversational ? styles.spoken : type.heading;
  return (
    <View style={[conversational ? null : styles.wrap, style]}>
      {!conversational && <View style={styles.sun} accessibilityElementsHidden importantForAccessibility="no" />}
      {asking ? (
        <Animated.View key="question" entering={FadeIn.delay(before ? REACTION_OUT_MS : 0).duration(1)}>
          <Streamed text={text} textStyle={textStyle} header />
        </Animated.View>
      ) : (
        <Animated.View key="reaction" exiting={FadeOut.duration(REACTION_OUT_MS)}>
          <Streamed text={before!} textStyle={textStyle} />
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 18 },
  words: { flexDirection: "row", flexWrap: "wrap" },
  // The coach screen's question style (src/screens/coach/index.tsx).
  spoken: { fontFamily: fonts.uiMedium, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: color.text },
  // The logo's sun, as on the opening, small: a flat ivory disc, a warm halo.
  sun: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: color.text,
    shadowColor: "#FFE3C4",
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
});

export default SteveSays;
