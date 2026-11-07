import { Tabs } from "expo-router";
import { type ColorValue, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type IconName } from "@/components/icons";
import { tap } from "@/components/ui";
import { colors } from "@/theme/tokens";

const tab = (title: string, name: IconName) => ({
  title,
  tabBarAccessibilityLabel: title,
  // five labels must fit the bar at any system font size, so this compact control opts out of scaling
  tabBarLabel: ({ color }: { color: ColorValue }) => (
    <Text allowFontScaling={false} numberOfLines={1} style={{ color, fontFamily: "Inter_500Medium", fontSize: 12 }}>{title}</Text>
  ),
  tabBarIcon: ({ color, focused }: { color: ColorValue; focused: boolean }) => <Icon name={name} color={String(color)} filled={focused} />,
});

export default function TabsLayout() {
  // Android is edge-to-edge: the tab bar adds the system nav-bar inset itself, so a fixed height squashes icon + label.
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenListeners={{ tabPress: () => tap() }}
      screenOptions={{
        headerShown: false,
        animation: "none", // tabs are peers used dozens of times a session: no transition
        tabBarActiveTintColor: colors.sageDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.cream, borderTopColor: colors.line, height: 60 + insets.bottom, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 6) },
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
