import React from "react";
import { Easing } from "react-native";
import {
  CardStyleInterpolators,
  createStackNavigator,
  StackCardStyleInterpolator,
  TransitionSpecs,
} from "@react-navigation/stack";
import HomeScreen from "../screens/home";
import SplashScreen from "../screens/onboarding";
import Instructions from "../screens/onboarding/instructions";
import SteveScreen from "../screens/steve";
import CoachScreen from "../screens/coach";
import ChallengeCompleted from "../screens/challenge-completed";
import PledgeDetail from "../screens/pledge-detail";
import SelectAppsView from "../screens/select-apps";
import { AccountScreen, DeleteAccountScreen, PastPledgesScreen } from "../screens/account";
import { color } from "../theme/tokens";

const Stack = createStackNavigator();

/**
 * Soft crossfade with a touch of lift: the incoming screen fades in while
 * rising a few points, the outgoing one fades out underneath. Calm, no
 * hard cuts, no sideways shove.
 */
const forSoftFade: StackCardStyleInterpolator = ({ current, next }) => {
  const translateY = current.progress.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });
  const opacity = current.progress.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [0, 0.85, 1],
  });
  // Dim the screen beneath when something new comes over it.
  const underOpacity = next
    ? next.progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.6] })
    : 1;
  return {
    cardStyle: { opacity, transform: [{ translateY }] },
    containerStyle: { opacity: underOpacity },
  };
};

const softTiming = {
  animation: "timing" as const,
  config: { duration: 420, easing: Easing.out(Easing.cubic) },
};

const INK = color.bg;

const softFade = {
  headerShown: false,
  cardStyle: { backgroundColor: INK },
  cardStyleInterpolator: forSoftFade,
  transitionSpec: { open: softTiming, close: softTiming },
  cardOverlayEnabled: false,
};

// Native-feeling iOS sheet: slides up, sits below the status bar, dims the screen beneath.
const modalOptions = {
  presentation: "modal" as const,
  headerShown: false,
  cardStyle: { backgroundColor: INK },
  cardStyleInterpolator: CardStyleInterpolators.forModalPresentationIOS,
  cardOverlayEnabled: true,
  cardShadowEnabled: true,
  gestureEnabled: true,
  gestureResponseDistance: 400,
  gestureDirection: "vertical" as const,
  transitionSpec: {
    open: TransitionSpecs.TransitionIOSSpec,
    close: TransitionSpecs.TransitionIOSSpec,
  },
};

const AppNavigator = ({ initialRouteName }) => {
  return (
    <Stack.Navigator initialRouteName={initialRouteName} screenOptions={softFade}>
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        // From the seal, Home makes its own entrance over the seal's last
        // frame (screens/home/sealed-entrance.tsx), so no crossfade.
        options={({ route }: any) => ({
          ...softFade,
          gestureEnabled: false,
          ...(route?.params?.entrance === "sealed" ? { animationEnabled: false } : {}),
        })}
      />
      <Stack.Screen name="PledgeDetail" component={PledgeDetail} />
      <Stack.Screen name="Account" component={AccountScreen} />
      <Stack.Screen name="PastPledges" component={PastPledgesScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen
        name="Coach"
        component={CoachScreen}
        // From the opener the sun has already flown into place: no crossfade.
        options={({ route }: any) => ({ ...softFade, ...(route?.params?.fromLogo ? { animationEnabled: false } : {}) })}
      />
      <Stack.Screen
        name="Instructions"
        component={Instructions}
        // From Steve's first question the steps go on as his conversation,
        // with him in the same spot: no crossfade (owner, 23 Nov 2026).
        options={({ route }: any) => ({ ...softFade, ...(route?.params?.coached ? { animationEnabled: false } : {}) })}
      />
      <Stack.Screen
        name="ChallengeCompleted"
        component={ChallengeCompleted}
        options={{ ...softFade, gestureEnabled: false }}
      />
      {/* Talking to Steve, from Home's bar (Paper Coach E). */}
      <Stack.Screen name="Steve" component={SteveScreen} />
      <Stack.Screen name="SelectApps" component={SelectAppsView} options={modalOptions} />
    </Stack.Navigator>
  );
};

export default AppNavigator;
