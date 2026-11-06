import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { Icon, type IconName } from "@/components/icons";
import { tap } from "@/components/ui";
import { colors } from "@/theme/tokens";

const tab = (title: string, name: IconName) => ({
  title,
  tabBarAccessibilityLabel: title,
  tabBarIcon: ({ color, focused }: { color: ColorValue; focused: boolean }) => <Icon name={name} color={String(color)} filled={focused} />,
});

export default function TabsLayout() {
  return (
    <Tabs
      screenListeners={{ tabPress: () => tap() }}
      screenOptions={{
        headerShown: false,
        animation: "fade",
        tabBarActiveTintColor: colors.sageDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.cream, borderTopColor: colors.line, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: "Inter_500Medium", fontSize: 12, paddingBottom: 6 },
      }}
    >
      <Tabs.Screen name="home" options={tab("Home", "home")} />
      <Tabs.Screen name="sol" options={tab("Sol", "chat")} />
      <Tabs.Screen name="calm" options={tab("Calm", "wind")} />
      <Tabs.Screen name="journey" options={tab("Journey", "sprout")} />
      <Tabs.Screen name="me" options={tab("Me", "heart")} />
    </Tabs>
  );
}
