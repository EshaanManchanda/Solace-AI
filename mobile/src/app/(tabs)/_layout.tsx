import { Tabs } from "expo-router";
import { Text } from "react-native";
import { colors } from "@/theme/tokens";

const icon = (glyph: string) => ({ focused }: { focused: boolean }) => (
  <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{glyph}</Text>
);

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.sageDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.cream, borderTopColor: colors.line, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: "Inter_500Medium", fontSize: 12, paddingBottom: 6 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: icon("🏡"), tabBarAccessibilityLabel: "Home" }} />
      <Tabs.Screen name="sol" options={{ title: "Sol", tabBarIcon: icon("💬"), tabBarAccessibilityLabel: "Talk to Sol" }} />
      <Tabs.Screen name="journey" options={{ title: "Journey", tabBarIcon: icon("🌱"), tabBarAccessibilityLabel: "Journey" }} />
      <Tabs.Screen name="me" options={{ title: "Me", tabBarIcon: icon("🤍"), tabBarAccessibilityLabel: "Me" }} />
    </Tabs>
  );
}
