import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ActivityIcons } from "../../../../modules/pledge-activity-labels";
import GlassSurface from "../../../components/ink/glass-surface";
import { color, fonts } from "../../../theme/tokens";
import { TimeBackPicture } from "./set-time-limit";

/**
 * Step: Steve's plan (owner, 21 Nov 2026: "the agent makes a
 * recommendation"). What he proposes, on the same glass as a pledge card:
 * the apps chosen, the limit, how long; what it gives back under it. The
 * question above it is his line (src/screens/coach/recommend.ts); the
 * footer says yes or opens the limit and length steps to change it.
 */
const StevePlan: React.FC<{
  limit: number;
  days: number;
  familyActivitySelection: string | null;
}> = ({ limit, days, familyActivitySelection }) => (
  <View style={styles.container}>
    <GlassSurface style={styles.card}>
      <ActivityIcons familyActivitySelection={familyActivitySelection} style={styles.apps} />
      <View style={styles.rows}>
        <Text style={styles.row}>
          <Text style={styles.bold}>{limit === 0 ? "Blocked" : `${limit} min`}</Text>
          {limit === 0 ? " all day" : " a day"}
        </Text>
        <Text style={styles.row}>
          for <Text style={styles.bold}>{days} days</Text>
        </Text>
      </View>
    </GlassSurface>
    <TimeBackPicture minutes={limit} familyActivitySelection={familyActivitySelection} />
  </View>
);

const styles = StyleSheet.create({
  container: { alignSelf: "stretch" },
  card: { paddingVertical: 18, paddingHorizontal: 20, gap: 14 },
  apps: { height: 24 },
  rows: { gap: 2 },
  row: { fontFamily: fonts.ui, fontSize: 24, lineHeight: 30, letterSpacing: -0.36, color: color.textSecondary },
  bold: { fontFamily: fonts.uiSemibold, color: color.text },
});

export default StevePlan;
