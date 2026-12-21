import React from "react";
import { View, StyleSheet, useWindowDimensions } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SetTimeLimit from "./setup/set-time-limit";
import SetDuration from "./setup/set-duration";
import SetApps from "./setup/set-apps";
import SetPurpose, { ReasonFilms } from "./setup/set-purpose";
import SocialSignInButtons from "../../components/buttons/social-sign-in-buttons";
import ScreenTimeMirror from "./setup/screen-time-mirror";
import Seal from "./setup/seal";
import InkScreen from "../../components/ink/ink-screen";
import PillButton from "../../components/ink/pill-button";
import Caption from "../../components/ink/caption";
import { Dissolve } from "../../components/ink/line";
import { StepName, usePledgeWizard } from "./use-pledge-wizard";
import SteveSays, { sayDuration } from "../coach/steve-says";
import Max from "../coach/max";
import { LAYOUT } from "../coach/coach-take";
import { reactToReasons, reactToWhen } from "../coach/recommend";
import StevePlan from "./setup/steve-plan";

/**
 * The one line at the top of each step, said by Steve, the coach, the way
 * someone talks (owner, 20 Nov 2026: "the rest of the onboarding AI style",
 * "what's this time for..."). The steps' backgrounds stay as they were.
 */
const QUESTION: Record<StepName, string> = {
  // Then the report tells it as a story, a week to a lifetime (owner, 17 Nov 2026).
  mirror: "Let's take a look at your screen time.",
  // One story from the mirror to the seal (owner, 18 Nov 2026), told to the
  // user straight: the time, what it's for, who takes it, how much they get.
  // After what the time is for: the apps are what stands in its way
  // (owner, 21 Dec 2026: each question follows from the last answer).
  apps: "So which apps get in the way?",
  // Said by Steve from his recommendation (src/screens/coach/recommend.ts).
  plan: "",
  // After the mirror it answers the number on it (owner, 17 Nov 2026: the
  // onboarding as a story). Without a mirror, PURPOSE_ALONE.
  // The answers are what they'd do instead (Sleep, Focus, People, Presence),
  // so the question asks exactly that (owner, 21 Dec 2026).
  purpose: "If you had that time back, what would you do with it?",
  // An instruction, not a riddle (owner, 18 Nov 2026: "How much will you give
  // them a day?" was confusing).
  limit: "Your call. How much time a day for these?",
  duration: "And for how many days?",
  signin: "Last thing. Put your name on it.",
  // Drawn by the seal itself ("I, NAME, PLEDGE.").
  seal: "",
};

/** The purpose question on a pledge without the mirror before it. */
const PURPOSE_ALONE = "So, what's this time for?";

/**
 * Space between the question and the control, per step (v2 Paper B1–B8,
 * "Content" padding-top). The control is not centred: Paper places it.
 */
const CONTROL_TOP: Record<StepName, number> = {
  mirror: 40,
  apps: 28,
  plan: 32,
  purpose: 40,
  limit: 40,
  duration: 160,
  signin: 28,
  seal: 0,
};

/**
 * Making a pledge (v2 Paper group "B"): one question per screen, dissolving
 * to the next, solid ivory buttons (owner, 8 Nov 2026). The first pledge
 * opens with the 7-day mirror, unless the coach already showed the week.
 * Sign-in comes before the seal only when nobody is signed in. No money
 * (coach pivot, 20 Nov 2026). The seal is always last and draws its own screen (Paper v2.1 B9).
 */
const Instructions: React.FC = () => {
  // iPhone SE and other 667-pt screens: the limit step's time back ran
  // under the button (19 Nov 2026), so its gaps tighten there.
  const { width, height } = useWindowDimensions();
  const compact = height < 700;
  const insets = useSafeAreaInsets();
  const w = usePledgeWizard();
  const { step, steps, index } = w;
  const continueLabel = step === "purpose" && w.reasons.length === 0 ? "Skip for now" : "Continue";
  const counter = `Step ${index + 1} of ${steps.length}`;
  // Steve's recommendation; once changed by hand, he goes along with it.
  const changed =
    w.adjusting && (w.timeValue !== w.recommendation.limit || w.durationDays !== w.recommendation.days);
  const planLine = changed ? "Here's your plan. Good to go?" : w.recommendation.line;

  // Coming from Steve's first question, the steps are his conversation
  // (owner, 23 Nov 2026): he stays put above, says something back to the
  // last answer, then asks; the question sits where his first one did.
  const talking = w.coached;
  const question =
    step === "plan" ? planLine : step === "purpose" && !steps.includes("mirror") ? PURPOSE_ALONE : QUESTION[step];
  const reaction = !talking
    ? undefined
    : step === "purpose"
    ? reactToWhen(w.when)
    : step === "apps"
    ? reactToReasons(w.reasons)
    : undefined;
  // The coach's question top (src/screens/coach), less where content starts here.
  const questionTop = Math.max(8, height * LAYOUT.askSunY + 70 - (insets.top + 8 + 44));

  if (step === "seal") {
    return (
      <Seal
        counter={counter}
        steve={talking}
        onBack={w.onBack}
        name={w.name}
        setName={w.setName}
        timeValue={w.timeValue}
        durationDays={w.durationDays}
        starting={w.starting}
        onSeal={w.startPledge}
      />
    );
  }

  return (
    <InkScreen
      onBack={w.canLeave ? w.onBack : undefined}
      backLabel={index > 0 ? "Back" : "Cancel"}
      // In Steve's conversation there's no form to count through.
      topRight={talking ? undefined : <Caption>{counter}</Caption>}
      // Steve stays where the coach's screen left him, for every step.
      overlay={
        talking ? (
          <Max
            mode="sun"
            cx={width / 2}
            cy={height * LAYOUT.askSunY}
            scale={LAYOUT.askSunScale}
            pulseKey={index}
            awake
          />
        ) : undefined
      }
      backdrop={step === "purpose" ? <ReasonFilms reasons={w.reasons} /> : undefined}
      footer={
        step === "signin" ? (
          // The provider buttons sit at the bottom, where the thumb is (owner, 18 Nov 2026), above Back.
          <>
            {!w.starting && <SocialSignInButtons tone="dark" onSignedIn={w.onSignedIn} />}
            <PillButton text="Back" tone="quiet" onPress={w.onBack} />
          </>
        ) : step === "plan" ? (
          // Yes, or open the limit and length steps with Steve's numbers in them.
          <>
            <PillButton text="Sounds good" onPress={w.acceptPlan} />
            <PillButton text="Let me change it" tone="quiet" onPress={w.adjustPlan} />
          </>
        ) : (
          <>
            <PillButton text={continueLabel} onPress={w.onContinue} disabled={w.continueDisabled} busy={w.starting} />
            {/* No quiet Cancel on "Your last seven days" (owner, 9 Nov 2026); the chevron still leaves. */}
            {w.canLeave && step !== "mirror" && (
              <PillButton text={index > 0 ? "Back" : "Cancel"} tone="quiet" onPress={w.onBack} />
            )}
          </>
        )
      }
    >
      <Dissolve id={step} style={styles.step}>
        <SteveSays
          text={question}
          before={reaction}
          conversational={talking}
          style={talking ? { marginTop: questionTop } : styles.question}
        />
        <Animated.View
          // In the conversation the answers come once Steve has asked.
          entering={talking ? FadeIn.delay(sayDuration(question, reaction)).duration(400) : undefined}
          style={[styles.control, { paddingTop: compact && step === "limit" ? 20 : CONTROL_TOP[step] }]}
        >
          {step === "mirror" ? (
            <ScreenTimeMirror
              authorizationStatus={w.authorizationStatus}
              setAuthorizationStatus={w.setAuthorizationStatus}
              onStoryEnd={w.onMirrorStoryEnd}
            />
          ) : step === "apps" ? (
            <SetApps
              authorizationStatus={w.authorizationStatus}
              setAuthorizationStatus={w.setAuthorizationStatus}
              selectionEvent={w.selectionEvent}
              setSelectionEvent={w.setSelectionEvent}
              onSelectionComplete={() => w.setIndex(steps.indexOf("apps") + 1)}
            />
          ) : step === "plan" ? (
            <StevePlan
              limit={w.timeValue}
              days={w.durationDays}
              familyActivitySelection={w.selectionEvent?.familyActivitySelection ?? null}
            />
          ) : step === "purpose" ? (
            <SetPurpose
              reasons={w.reasons}
              toggleReason={w.toggleReason}
            />
          ) : step === "limit" ? (
            <SetTimeLimit
              timeValue={w.timeValue}
              setTimeValue={w.setTimeValue}
              familyActivitySelection={w.selectionEvent?.familyActivitySelection ?? null}
            />
          ) : step === "duration" ? (
            <SetDuration durationDays={w.durationDays} setDurationDays={w.setDurationDays} />
          ) : null}
        </Animated.View>
      </Dissolve>
    </InkScreen>
  );
};

const styles = StyleSheet.create({
  step: { flex: 1 },
  // Steve's sun takes the room the old 24 pt gap gave the question.
  question: { marginTop: 4 },
  control: { flex: 1 },
});

export default Instructions;
