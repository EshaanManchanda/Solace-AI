import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon, type IconName } from "@/components/icons";
import { Sol } from "@/components/sol";
import { Button, DemoPill, PressScale, rise, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { startChat } from "@/lib/chat";
import { localDate } from "@/lib/date";
import { K_ANSWERS } from "@/lib/session";
import { colors } from "@/theme/tokens";

type Stats = { xp: number; level: number; levelProgress: number; streak: number; checkedInToday: boolean };

const AFFIRMATIONS = [
  "I can take this one breath at a time.",
  "My feelings are valid, and they will pass.",
  "I am allowed to rest.",
  "Small steps still move me forward.",
  "I am doing the best I can today.",
  "I deserve the same kindness I give others.",
  "Showing up is enough for today.",
];
const affirmationOfDay = () => AFFIRMATIONS[Math.floor(Date.now() / 86400000) % AFFIRMATIONS.length];

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function suggestion(h: number, checkedIn: boolean) {
  if (!checkedIn) return { text: "Start with a quick check-in. It takes under a minute.", cta: "Check in", to: "/checkin" as const };
  if (h >= 20) return { text: "Winding down? A few slow breaths can help you sleep.", cta: "Breathe", to: "/breathe" as const };
  return { text: "Want to talk through your day with Sol?", cta: "Talk to Sol", to: "chat" as const };
}

/** XP fill animated with transform only (scaleX from the left edge). */
function XpBar({ progress, label }: { progress: number; label: string }) {
  const [w, setW] = useState(0);
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withSpring(Math.max(progress, 0.04), { stiffness: 200, damping: 24 });
  }, [progress, p]);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: -w / 2 }, { scaleX: p.value }, { translateX: w / 2 }] }));
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} className="mt-2 h-2.5 overflow-hidden rounded-full bg-sage-soft" accessibilityLabel={label}>
      <Animated.View style={fill} className="h-full w-full rounded-full bg-sage" />
    </View>
  );
}

const enter = rise;

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [offline, setOffline] = useState(false);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(K_ANSWERS).then((r) => r && setName(JSON.parse(r).name ?? "")).catch(() => {});
      setOffline(false);
      api<Stats>(`/stats?today=${localDate()}`)
        .then(setStats)
        .catch(() => setOffline(true));
    }, []),
  );

  const loading = !stats && !offline;
  const s = stats ?? { xp: 0, level: 1, levelProgress: 0, streak: 0, checkedInToday: false };
  const tip = suggestion(new Date().getHours(), s.checkedInToday);
  const actions = [
    { label: "Check in", glyph: "edit" as IconName, to: "/checkin" as const },
    { label: "Breathe", glyph: "wind" as IconName, to: "/breathe" as const },
    { label: "Talk to Sol", glyph: "chat" as IconName, to: "chat" as const },
    { label: "Resources", glyph: "book" as IconName, to: "/resources" as const },
  ];

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
      <ScrollView contentContainerClassName="px-5 pb-8 pt-4" showsVerticalScrollIndicator={false}>
        <Text accessibilityRole="header" className="font-heading text-3xl text-ink">
          {greeting()}
          {name ? `, ${name}` : ""}
        </Text>
        <Text className="mt-1 font-body text-base text-muted">
          {s.checkedInToday ? "You’ve checked in today. Lovely." : "How is your heart today?"}
        </Text>
        <DemoPill />

        <Animated.View entering={enter(0)} className={`mt-5 flex-row items-center gap-4 rounded-sheet bg-card p-5 ${loading ? "opacity-60" : ""}`}>
          <Sol size={104} level={s.level} />
          <View className="flex-1">
            <Text className="font-bold text-sm text-sage-dark">LEVEL {s.level}</Text>
            <XpBar progress={s.levelProgress} label={`${s.xp} experience points`} />
            <Text className="mt-2 font-body text-sm text-muted">{s.xp} XP</Text>
            <View className="mt-1 flex-row items-center gap-1.5">
              <Icon name="flame" color={colors.blush} size={18} filled />
              <Text className="font-medium text-base text-ink">
                {s.streak} day{s.streak === 1 ? "" : "s"} streak
              </Text>
            </View>
          </View>
        </Animated.View>

        {offline && (
          <Text accessibilityRole="alert" className="mt-3 text-center font-body text-sm text-muted">
            Sol is waking up. Your progress will appear in a moment.
          </Text>
        )}

        <Animated.View entering={enter(1)} className="mt-5 rounded-sheet bg-peach-soft p-5">
          <Text className="font-bold text-xs tracking-widest text-muted">SOL SUGGESTS</Text>
          <Text className="mt-2 font-body text-lg leading-7 text-ink">{tip.text}</Text>
          <View className="mt-3 self-start"><Button label={tip.cta} onPress={() => (tip.to === "chat" ? startChat(router) : router.push(tip.to))} /></View>
        </Animated.View>

        <Animated.View entering={enter(2)} className="mt-5 flex-row flex-wrap justify-between gap-y-3">
          {actions.map((a) => (
            <PressScale
              key={a.label}
              accessibilityLabel={a.label}
              onPress={() => { tap(); if (a.to === "chat") startChat(router); else router.push(a.to); }}
              className="min-h-[88px] w-[48.5%] rounded-card border border-line bg-card"
            >
              <Icon name={a.glyph} color={colors.sageDark} size={26} />
              <Text className="mt-1 font-medium text-base text-ink">{a.label}</Text>
            </PressScale>
          ))}
        </Animated.View>

        <Animated.View entering={enter(3)} className="mt-5 rounded-sheet border border-line bg-card p-5">
          <Text className="font-bold text-xs tracking-widest text-muted">TODAY’S AFFIRMATION</Text>
          <Text className="mt-2 font-heading text-2xl leading-8 text-ink">“{affirmationOfDay()}”</Text>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
