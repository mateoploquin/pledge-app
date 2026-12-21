import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import {
  AuthorizationStatusType,
} from "react-native-device-activity/build/ReactNativeDeviceActivity.types";
import { AuthorizationStatus, getAuthorizationStatus } from "react-native-device-activity";
import { isActivityReportAvailable } from "../../../modules/pledge-activity-report";
import { Pledge, SelectionInfo } from "../../types";
import { startPledgeMonitoring } from "../home/home.controller";
import { CHALLENGE_DURATION } from "../home/home.constants";
import { haptics } from "../../utils/haptics";
import { addPledge, loadPledges, markTermsAccepted, newPledgeId } from "../../services/pledges";
import { sendPledgeData } from "../../services/sendPledgeData";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "../../firebaseConfig";
import { registerDevice } from "../../services/devices";
import { track } from "../../services/analytics";
import { recommend } from "../coach/recommend";

export type StepName = "mirror" | "apps" | "purpose" | "plan" | "limit" | "duration" | "signin" | "seal";

/** What the time is for: any of these, one tap each. */
export const REASONS = ["Sleep", "Focus", "People", "Presence"] as const;
export type Reason = (typeof REASONS)[number];

/** "Mateo" from "Mateo Ploquin"; empty when the account has no name. */
const firstName = (displayName?: string | null) => (displayName ?? "").trim().split(/\s+/)[0] ?? "";

/**
 * The state of making a pledge: which steps apply, what's been chosen, when
 * Continue is allowed, and starting the pledge. The start order matters:
 * backend, then Screen Time schedule, then local storage, then Home. Steps
 * must mount one at a time, because the mirror step acts on mount.
 * No account is needed until the very end: sign-in comes just before the
 * seal, only when nobody is signed in. No money anywhere (coach pivot,
 * owner 20 Nov 2026: App Review rejected money penalties under 3.2.2).
 * The seal is always last (owner, 16 Nov 2026), so holding it really starts
 * the pledge and the name on it comes from the account.
 */
export const usePledgeWizard = () => {
  const navigation = useNavigation<any>();
  // Coming from the coach (src/screens/coach), the week has been shown: no mirror.
  const params = useRoute<any>().params;
  // `talk`: Steve's conversation started from Home (a crossfade in, unlike `coached`).
  const coached = !!params?.coached || !!params?.talk;
  // The coach's first question, answered (chip or own words): Steve's plan uses it.
  const when: string | undefined = params?.when;

  const [selectionEvent, setSelectionEvent] = useState<SelectionInfo>();
  const [timeValue, setTimeValue] = useState(30);
  const [durationDays, setDurationDays] = useState(CHALLENGE_DURATION);
  // What the time is for: optional, several allowed (owner, 18 Nov 2026), in
  // the order tapped; saved with the pledge as "Sleep, People". No text box
  // (owner, 17 Nov 2026: the keyboard covered the picks).
  const [reasons, setReasons] = useState<Reason[]>([]);
  const toggleReason = useCallback(
    (r: Reason) => setReasons((rs) => (rs.includes(r) ? rs.filter((x) => x !== r) : [...rs, r])),
    []
  );
  const purpose = reasons.join(", ");
  // "I, ___, pledge." From the account once signed in; they can change it on the seal.
  const [name, setName] = useState("");
  const [authorizationStatus, setAuthorizationStatus] = useState<AuthorizationStatusType>();
  // Continue waits until the mirror's story has been told (owner, 18 Nov 2026).
  const [mirrorTold, setMirrorTold] = useState(false);
  const onMirrorStoryEnd = useCallback(() => setMirrorTold(true), []);

  // "ready" once someone is signed in.
  const [account, setAccount] = useState<"unknown" | "signedOut" | "ready">("unknown");
  // The mirror step is for the first pledge only; after that Home shows the number.
  const [firstPledge, setFirstPledge] = useState(true);

  const [starting, setStarting] = useState(false);
  // The user chose to change Steve's plan: the limit and length steps follow it.
  const [adjusting, setAdjusting] = useState(false);

  const steps = useMemo<StepName[]>(
    () => [
      ...(firstPledge && !coached && isActivityReportAvailable() ? (["mirror"] as StepName[]) : []),
      // Straight after the mirror: the time it showed, then what it's for
      // (owner, 17 Nov 2026), then which apps take it.
      "purpose",
      "apps",
      // Steve proposes the limit and length (owner, 21 Nov 2026); the two
      // steps to set them by hand come only when the user wants to change it.
      "plan",
      ...(adjusting ? (["limit", "duration"] as StepName[]) : []),
      ...(account === "ready" ? [] : (["signin"] as StepName[])),
      // Replaces Review and the terms checkbox: holding it agrees and starts.
      "seal",
    ],
    [firstPledge, coached, account, adjusting]
  );
  const [index, setIndex] = useState(0);
  const step = steps[Math.min(index, steps.length - 1)];

  // The pledge steps are one screen, so screen tracking cannot see them.
  useEffect(() => {
    track("pledge_step_viewed", { step, position: index + 1, steps: steps.length, first_pledge: firstPledge });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  useEffect(() => {
    setAuthorizationStatus(getAuthorizationStatus());
    loadPledges()
      .then((list) => setFirstPledge(list.length === 0))
      .catch(() => {});
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        setName((n) => n || firstName(user.displayName));
        refreshAccount(user);
      } else setAccount("signedOut");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Marks the account ready: the sign-in step drops out. */
  const refreshAccount = async (_user: User) => {
    setAccount("ready");
  };

  /** Records the pledge, registers its Screen Time schedule and opens Home. */
  /**
   * Starts the pledge. `ready` is the seal's closing animation (the sun
   * becoming the logo): Home waits for it, so the pledge starts while it
   * plays. Returns whether the pledge started.
   */
  const startPledge = useCallback(async (ready?: Promise<unknown>): Promise<boolean> => {
    if (starting) return false;
    if (!selectionEvent?.familyActivitySelection) {
      Alert.alert("No apps chosen", "Go back and choose the apps you want to limit.");
      return false;
    }
    const pledge: Pledge = {
      id: newPledgeId(),
      selectionEvent,
      timeValue,
      durationDays,
      startedAt: new Date().toISOString(),
      synced: true,
      ...(purpose ? { purpose } : {}),
    };
    try {
      setStarting(true);
      const user = auth.currentUser;
      if (!user) throw new Error("You are signed out. Sign in again to start a pledge.");
      await sendPledgeData(
        { id: pledge.id, timeValue, durationDays, purpose: pledge.purpose },
        await user.getIdToken()
      );
      await startPledgeMonitoring(pledge, { fresh: true });
      await addPledge(pledge);
      // Holding the seal is agreeing to the terms ("Sealing means you agree…").
      await markTermsAccepted();
      track("terms_accepted");
      registerDevice();
      track("pledge_started", {
        limit_minutes: timeValue,
        duration_days: durationDays,
        first_pledge: firstPledge,
        has_purpose: !!pledge.purpose,
      });
      haptics.success();
      await ready;
      // Home comes into being over the seal's last frame (sealed-entrance.tsx).
      navigation.reset({ index: 0, routes: [{ name: "Home", params: { entrance: "sealed" } }] });
      return true;
    } catch (error: any) {
      console.error("Could not start the pledge:", error);
      track("pledge_start_failed", {
        reason: String(error?.response?.data?.error ?? error?.message ?? "unknown").slice(0, 200),
      });
      Alert.alert(
        "Could not start your pledge",
        error?.response?.data?.error ?? error?.message ?? "Please check Screen Time permissions and try again."
      );
      return false;
    } finally {
      setStarting(false);
    }
  }, [starting, selectionEvent, timeValue, durationDays, purpose, firstPledge, navigation]);

  /** Signed in on the sign-in step: it drops out, so the same index is the seal. */
  const onSignedIn = async () => {
    const user = auth.currentUser;
    if (!user) return;
    setName((n) => n || firstName(user.displayName));
    await refreshAccount(user);
  };

  const isLast = index >= steps.length - 1;

  // Steve's plan from what he was told: when it gets them, what it's for.
  const recommendation = useMemo(() => recommend(when, reasons), [when, reasons]);
  // Arriving on the plan, it shows his numbers; changed by hand, it keeps yours.
  useEffect(() => {
    if (step !== "plan" || adjusting) return;
    setTimeValue(recommendation.limit);
    setDurationDays(recommendation.days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  /** "Sounds good": on to the end, with the plan as shown. */
  const acceptPlan = () => {
    track("plan_accepted", { limit_minutes: timeValue, duration_days: durationDays, adjusted: adjusting });
    setAdjusting(false);
    setIndex(index + 1);
  };

  /** "Let me change it": the limit and length steps, filled with Steve's numbers. */
  const adjustPlan = () => {
    track("plan_adjust_opened");
    setAdjusting(true);
    setIndex(index + 1);
  };

  const onContinue = async () => {
    // Only which reason goes to analytics.
    if (step === "purpose") {
      track(purpose ? "purpose_set" : "purpose_skipped", { reason: purpose || "none", count: reasons.length });
    }
    if (isLast) await startPledge();
    else setIndex(index + 1);
  };

  const onBack = () => {
    if (index > 0) {
      track("pledge_step_back", { step });
      setIndex(index - 1);
    } else if (navigation.canGoBack()) {
      track("pledge_cancelled", { step });
      navigation.goBack();
    }
  };

  // Only the current step decides, so going Back never leaves a step's
  // button off (a shared "disabled" flag set by the card step used to).
  const continueDisabled =
    starting ||
    (step === "mirror" && (authorizationStatus !== AuthorizationStatus.approved || !mirrorTold)) ||
    (step === "apps" && !selectionEvent?.familyActivitySelection) ||
    step === "signin";

  const canLeave = index > 0 || navigation.canGoBack();

  return {
    navigation,
    steps,
    step,
    index,
    setIndex,
    isLast,
    recommendation,
    adjusting,
    coached,
    when,
    acceptPlan,
    adjustPlan,
    canLeave,
    continueDisabled,
    onMirrorStoryEnd,
    starting,
    onContinue,
    onBack,
    startPledge,
    selectionEvent,
    setSelectionEvent,
    timeValue,
    setTimeValue,
    durationDays,
    setDurationDays,
    purpose,
    reasons,
    toggleReason,
    name,
    setName,
    authorizationStatus,
    setAuthorizationStatus,
    signedIn: account === "ready",
    onSignedIn,
  };
};
