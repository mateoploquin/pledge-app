import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Alert, ActivityIndicator, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { AuthorizationStatus, getAuthorizationStatus } from "react-native-device-activity";
import InkScreen from "../../components/ink/ink-screen";
import PillButton from "../../components/ink/pill-button";
import { Line } from "../../components/ink/line";
import Caption from "../../components/ink/caption";
import Callout from "../../components/ink/callout";
import PressableScale from "../../components/buttons/pressable-scale";
import { openLegal } from "../../services/legal";
import { loadPledges } from "../../services/pledges";
import { PastPledge, deleteAccount, fetchAllPledges, signOut } from "../../services/account-api";
import { track } from "../../services/analytics";
import { color, fonts, radius, type } from "../../theme/tokens";

/**
 * Account (v2 Paper group "E"), opened from the icon on Home. Deliberately
 * plain: a glass list, no promotion. Apple requires delete account.
 */

// The contact address the legal pages already publish (backend/src/legal.ts).
const HELP_EMAIL = "mateoploquina@gmail.com";

/**
 * Help opens Mail with a message to us. It used to go through the in-app
 * browser, which only takes web links, so a mailto: did nothing (testers,
 * build 32). Without a mail app, the address is shown instead.
 */
const openHelp = async () => {
  const url = `mailto:${HELP_EMAIL}?subject=${encodeURIComponent("Pledge help")}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Write to us", HELP_EMAIL);
  }
};

const day = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

const Row: React.FC<{ label: string; value?: string; onPress?: () => void; first?: boolean }> = ({
  label,
  value,
  onPress,
  first,
}) => (
  <PressableScale
    onPress={onPress}
    disabled={!onPress}
    scaleTo={0.99}
    haptic="tap"
    accessibilityRole={onPress ? "button" : undefined}
    style={[styles.row, !first && styles.rowRule]}
  >
    <Text style={styles.rowLabel}>{label}</Text>
    {value !== undefined && <Text style={styles.rowValue}>{value}</Text>}
  </PressableScale>
);

/**
 * A list of onboarding's outlined option rows (owner, 18 Nov 2026: the rest
 * of the app speaks onboarding): each row its own hairline box, 8 apart.
 */
const Sheet: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <View style={styles.list}>{children}</View>
);

export const AccountScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [past, setPast] = useState<PastPledge[] | null>(null);
  const [running, setRunning] = useState(0);
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      fetchAllPledges()
        .then((all) => setPast(all.filter((p) => p.status !== "active")))
        .catch(() => setPast([]));
      loadPledges()
        .then((l) => setRunning(l.length))
        .catch(() => {});
    }, [])
  );

  const screenTime = getAuthorizationStatus() === AuthorizationStatus.approved ? "On" : "Off";

  const onSignOut = () => {
    if (running > 0) {
      Alert.alert(
        "A pledge is running",
        "Signing out would stop Pledge from watching your apps. Finish or give up your pledges first."
      );
      return;
    }
    Alert.alert("Sign out?", undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        onPress: async () => {
          await signOut().catch(() => {});
          track("signed_out");
          navigation.reset({ index: 0, routes: [{ name: "Splash" }] });
        },
      },
    ]);
  };

  return (
    <InkScreen
      onBack={() => navigation.goBack()}
      backLabel="Home"
      topRight={<Caption>Pledge</Caption>}
    >
      <ScrollView contentContainerStyle={[styles.scroll, styles.fill, styles.flush]} showsVerticalScrollIndicator={false}>
        <Line size="heading" text="Account" style={styles.title} />
        <Sheet>
          <Row
            first
            label="Past pledges"
            value={past ? String(past.length) : ""}
            onPress={() => navigation.navigate("PastPledges", { past })}
          />
          <Row label="Screen Time access" value={screenTime} />
          <Row label="Terms" onPress={() => openLegal("terms")} />
          <Row label="Privacy" onPress={() => openLegal("privacy")} />
          <Row label="Help" onPress={openHelp} />
        </Sheet>
        <View style={styles.fill} />
        {/* E1: 32 from the screen's bottom edge; InkScreen already keeps the home-indicator inset. */}
        <View style={[styles.actions, { marginBottom: 32 - insets.bottom }]}>
          <PillButton text="Sign out" tone="quiet" onPress={onSignOut} />
          <PressableScale onPress={() => navigation.navigate("DeleteAccount")} haptic="tap" style={styles.delete}>
            <Text style={styles.deleteText}>Delete account</Text>
          </PressableScale>
        </View>
      </ScrollView>
    </InkScreen>
  );
};

const OUTCOME: Record<PastPledge["status"], string> = {
  completed: "Kept",
  given_up: "Given up",
  // Older pledges, from when giving up cost money.
  surrendered: "Given up",
  forfeited: "Ended",
  active: "Running",
};

export const PastPledgesScreen: React.FC<{ navigation: any; route: any }> = ({ navigation, route }) => {
  const [past, setPast] = useState<PastPledge[] | null>(route.params?.past ?? null);
  useEffect(() => {
    fetchAllPledges()
      .then((all) => setPast(all.filter((p) => p.status !== "active")))
      .catch(() => {});
  }, []);
  return (
    <InkScreen onBack={() => navigation.goBack()} backLabel="Account" topRight={<Caption>Account</Caption>}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Line size="heading" text="Past pledges" style={styles.title} />
        {past === null ? (
          <ActivityIndicator color={color.text} />
        ) : past.length === 0 ? (
          <Text style={styles.body}>No past pledges yet.</Text>
        ) : (
          <Sheet>
            {past.map((p, i) => (
              <View key={p.id} style={[styles.row, styles.rowTwoLine, i > 0 && styles.rowRule]}>
                <View style={styles.rowText}>
                  <Text style={styles.rowLabel}>
                    {p.durationDays} days{p.timeValue !== undefined ? `, ${p.timeValue} min a day` : ""}
                  </Text>
                  <Text style={styles.rowSub}>Ended {day(p.completedAt ?? p.givenUpAt ?? p.chargedAt ?? p.endsAt)}</Text>
                </View>
                <Text style={p.status === "completed" ? styles.outcomeKept : styles.outcomePaid}>
                  {OUTCOME[p.status] ?? "Ended"}
                </Text>
              </View>
            ))}
          </Sheet>
        )}
      </ScrollView>
    </InkScreen>
  );
};

export const DeleteAccountScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [running, setRunning] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    loadPledges()
      .then((l) => setRunning(l.length))
      .catch(() => {});
  }, []);

  const onDelete = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteAccount();
      track("account_deleted", { running_pledges: running });
      navigation.reset({ index: 0, routes: [{ name: "Splash" }] });
    } catch (error: any) {
      Alert.alert(
        "Couldn't delete your account",
        error?.response?.data?.error ?? error?.message ?? "Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <InkScreen
      onBack={() => navigation.goBack()}
      backLabel="Account"
      topRight={<Caption>Account</Caption>}
      footer={
        <View style={styles.footer}>
          <PillButton text="Keep my account" tone="primary" onPress={() => navigation.goBack()} disabled={busy} />
          <PillButton
            text="Delete account"
            tone="consequential"
            onPress={onDelete}
            busy={busy}
          />
        </View>
      }
    >
      <View style={styles.scroll}>
        <Line size="heading" text="Delete your account?" style={[styles.title, styles.titleTight]} />
        <Text style={styles.body}>This removes your account and pledge history. It can't be undone.</Text>
        {running > 0 && (
          <View style={styles.callout}>
            <Callout
            compact
              title={running === 1 ? "You have 1 pledge running." : `You have ${running} pledges running.`}
              text={`Deleting your account gives ${running === 1 ? "it" : "them"} up.`}
            />
          </View>
        )}
      </View>
    </InkScreen>
  );
};

const styles = StyleSheet.create({
  // E1-E4: title top = status bar + 56 top row + 24. InkScreen's top row ends
  // 4 higher than Paper's (inset + 8 + 44 vs inset + 56), so 24 + 4 here.
  scroll: { paddingTop: 28, paddingBottom: 24 },
  fill: { flexGrow: 1 },
  // E1: the actions end at the bottom margin set on them.
  flush: { paddingBottom: 0 },
  title: { marginBottom: 24 },
  // E4: the body sits 14 under the title.
  titleTight: { marginBottom: 14 },
  list: { gap: 8 },
  // Onboarding's option row: a hairline box, 12 corners, 20 in.
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: color.divider,
    borderRadius: radius.control,
  },
  // Past pledges: two lines.
  rowTwoLine: { paddingVertical: 12 },
  rowRule: {},
  rowText: { flex: 1, gap: 4 },
  rowLabel: { ...type.row, color: color.textSecondary },
  rowSub: type.small,
  rowValue: { ...type.row, color: color.textTertiary },
  rowStrong: { ...type.row, fontFamily: fonts.uiSemibold },
  outcomeKept: { ...type.row, fontFamily: fonts.uiSemibold },
  outcomePaid: { ...type.row, color: color.textSecondary },
  body: type.body,
  callout: { marginTop: 20 },
  actions: { gap: 4, paddingTop: 24 },
  delete: { height: 48, alignItems: "center", justifyContent: "center" },
  deleteText: { ...type.row, fontFamily: fonts.uiMedium, color: color.error },
  // E4: 12 between the two buttons (InkScreen's footer gap is 4).
  footer: { alignSelf: "stretch", gap: 12 },
});
