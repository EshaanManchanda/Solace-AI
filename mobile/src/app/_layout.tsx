import "../global.css";
import "@/utils/fetch-polyfill";

import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SessionProvider, useSession } from "@/lib/session";
import { useNotificationLinks } from "@/lib/use-notification-links";
import { colors } from "@/theme/tokens";

export { ErrorBoundary } from "expo-router";

SplashScreen.preventAutoHideAsync();

function Routes() {
  const { ready, onboarded } = useSession();
  useNotificationLinks(ready && onboarded);
  return (
    <Stack screenOptions={{ headerShown: false, animation: "fade", contentStyle: { backgroundColor: colors.cream } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="intro" />
      <Stack.Screen name="questions" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="reset" />
      <Stack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
      <Stack.Screen name="chat/[id]" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="reminders" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="private" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="friend" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="meditate" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="sounds" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="stopwatch" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="memory" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="wellbeing" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="resources" options={{ animation: "slide_from_right" }} />
      <Stack.Screen name="checkin" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
      <Stack.Screen name="breathe" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
    </Stack>
  );
}

export default function Layout() {
  const [loaded] = useFonts({ Fraunces_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);
  if (!loaded) return null;

  return (
    <>
      <StatusBar style="dark" />
      <SessionProvider>
        <Routes />
      </SessionProvider>
    </>
  );
}
