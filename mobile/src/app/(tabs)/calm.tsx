import { useRouter } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon, type IconName } from "@/components/icons";
import { Sol } from "@/components/sol";
import { PressScale, rise, tap } from "@/components/ui";
import { colors } from "@/theme/tokens";

const ITEMS = [
  { label: "Breathe", sub: "A guided minute to slow down", glyph: "wind", to: "/breathe" },
  { label: "Nature sounds", sub: "Rain, ocean, forest and more", glyph: "music", to: "/sounds" },
  { label: "Meditation timer", sub: "1 to 10 quiet minutes, with a soft chime", glyph: "wind", to: "/meditate" },
  { label: "Stopwatch", sub: "Time a pause, a walk or a stretch", glyph: "timer", to: "/stopwatch" },
  { label: "Memory pairs", sub: "A gentle game, no clock, no score", glyph: "game", to: "/memory" },
] as const satisfies readonly { label: string; sub: string; glyph: IconName; to: string }[];

export default function Calm() {
  const router = useRouter();
  return (
    <SafeAreaView className="flex-1 bg-cream">
      <Text accessibilityRole="header" className="px-5 pt-3 font-heading text-3xl text-ink">Calm</Text>
      <ScrollView contentContainerClassName="gap-3 px-5 pb-8 pt-2">
        <View className="items-center py-2">
          <Sol size={96} level={2} />
          <Text className="mt-2 font-body text-base text-muted">Pick something to settle into</Text>
        </View>
        {ITEMS.map((it, i) => (
          <Animated.View key={it.to} entering={rise(i)}>
            <PressScale
              accessibilityLabel={`${it.label}. ${it.sub}`}
              onPress={() => { tap(); router.push(it.to); }}
              className="min-h-[72px] rounded-card border border-line bg-card"
              inner="flex-1 flex-row items-center gap-3 px-4"
            >
              <Icon name={it.glyph} color={colors.sageDark} size={26} />
              <View className="flex-1">
                <Text className="font-medium text-base text-ink">{it.label}</Text>
                <Text className="font-body text-sm text-muted">{it.sub}</Text>
              </View>
              <Icon name="chevron" color={colors.muted} size={20} />
            </PressScale>
          </Animated.View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
