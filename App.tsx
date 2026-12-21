// App.tsx
import React, { useCallback, useState } from "react";
import { View } from "react-native";
import "react-native-gesture-handler";
import { NavigationContainer } from "@react-navigation/native";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PostHogProvider } from "posthog-react-native";
import useAppInit from "./src/hooks/useAppInit";
import AppNavigator from "./src/navigation";
import LaunchSunset from "./src/components/ink/launch-sunset";
import { color } from "./src/theme/tokens";
// Defines the background heartbeat task at launch, so silent pushes can run it.
import "./src/services/devices";
import { posthog } from "./src/services/analytics";

SplashScreen.preventAutoHideAsync();

export default function App() {
  const { isLoadingComplete, initialRouteName } = useAppInit();
  // The launch sunset plays over everything, then unmounts.
  const [drawn, setDrawn] = useState(false);
  const [sunsetDone, setSunsetDone] = useState(false);
  const onSunsetDone = useCallback(() => setSunsetDone(true), []);

  // The static splash hides as soon as the sunset draws (launch-sunset.tsx),
  // which starts as an exact copy of it; the app is marked drawn on layout.
  const onLayoutRootView = useCallback(() => setDrawn(true), []);
  const loaded = !!initialRouteName && isLoadingComplete;

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      {loaded && (
        <NavigationContainer>
            {/* Inside the container so it can name screens (react-navigation v6). */}
            <PostHogProvider
              client={posthog}
              autocapture={{ captureScreens: true, captureTouches: true }}
            >
              <SafeAreaProvider>
                <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
                  <AppNavigator initialRouteName={initialRouteName} />
                </View>
              </SafeAreaProvider>
            </PostHogProvider>
        </NavigationContainer>
      )}
      {!sunsetDone && <LaunchSunset ready={drawn} onDone={onSunsetDone} />}
    </View>
  );
}
