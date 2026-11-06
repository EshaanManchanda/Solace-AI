import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon, type IconName } from "@/components/icons";
import { Sol } from "@/components/sol";
import { Button, DemoPill, Skeleton, rise } from "@/components/ui";
import { api } from "@/lib/api";
import { localDate } from "@/lib/date";
import { MOODS } from "@/lib/moods";
import { colors } from "@/theme/tokens";

type Checkin = { mood: number; emotions: string[]; note: string | null; local_date: string };
type Stats = { xp: number; level: number; streak: number };

const addDays = (ymd: string, n: number) => {
  const d = new Date(`${ymd}T12:00:00`);
  d.setDate(d.getDate() + n);
  return localDate(d);
};
const dow = (ymd: string) => new Date(`${ymd}T12:00:00`).toLocaleDateString(undefined, { weekday: "narrow" });

export default function Journey() {
  const router = useRouter();
  const [checkins, setCheckins] = useState<Checkin[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    Promise.all([api<Checkin[]>("/checkins?days=30"), api<Stats>(`/stats?today=${localDate()}`)])
      .then(([c, s]) => { setCheckins(c); setStats(s); })
      .catch(() => { setError(true); setCheckins([]); });
  }, []);
  useFocusEffect(load);

  const today = localDate();
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const byDate = new Map((checkins ?? []).map((c) => [c.local_date, c]));
  const noted = (checkins ?? []).filter((c) => c.note).slice(0, 3);

  const badges = [
    { title: "First check-in", got: (checkins?.length ?? 0) > 0, glyph: "sprout" as IconName },
    { title: "3-day streak", got: (stats?.streak ?? 0) >= 3, glyph: "flame" as IconName },
    { title: "7-day streak", got: (stats?.streak ?? 0) >= 7, glyph: "star" as IconName },
    { title: "Level 2", got: (stats?.level ?? 1) >= 2, glyph: "heart" as IconName },
  ];

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
      <ScrollView contentContainerClassName="px-5 pb-8 pt-4" showsVerticalScrollIndicator={false}>
        <Text accessibilityRole="header" className="font-heading text-3xl text-ink">Your journey</Text>
        <Text className="mt-1 font-body text-base text-muted">Small moments, noticed.</Text>
        <DemoPill />

        {checkins === null ? (
          <View accessibilityLabel="Loading your journey" className="gap-4 pt-5">
            <Skeleton className="h-36" />
            <View className="flex-row gap-3"><Skeleton className="h-20 flex-1" /><Skeleton className="h-20 flex-1" /><Skeleton className="h-20 flex-1" /></View>
            <Skeleton className="h-24" />
          </View>
        ) : (
          <>
            {error && (
              <Text accessibilityRole="alert" className="mt-3 font-body text-sm text-muted">
                Can’t reach Sol right now. If the server is waking up, pull back to this tab in a few seconds.
              </Text>
            )}

            <Animated.View entering={rise(0)} className="mt-5 rounded-sheet bg-card p-5">
              <Text className="font-bold text-xs tracking-widest text-muted">THIS WEEK</Text>
              <View className="mt-4 flex-row justify-between">
                {week.map((d) => {
                  const c = byDate.get(d);
                  const m = c && MOODS.find((x) => x.value === c.mood);
                  return (
                    <View key={d} className="items-center" accessible accessibilityLabel={`${d}: ${m ? m.label : "no check-in"}`}>
                      <View className={`h-11 w-11 items-center justify-center rounded-full ${m ? "bg-sage-soft" : "border border-dashed border-line"} ${d === today ? "border-2 border-sage" : ""}`}>
                        <Text className="text-xl">{m ? m.face : ""}</Text>
                      </View>
                      <Text className="mt-1 font-body text-xs text-muted">{dow(d)}</Text>
                      <Text className="font-body text-[10px] text-muted">{m ? m.label : "·"}</Text>
                    </View>
                  );
                })}
              </View>
            </Animated.View>

            <Animated.View entering={rise(1)} className="mt-4 flex-row gap-3">
              {[
                { v: stats?.streak ?? 0, l: "day streak" },
                { v: stats?.level ?? 1, l: "level" },
                { v: stats?.xp ?? 0, l: "XP" },
              ].map((s) => (
                <View key={s.l} className="flex-1 items-center rounded-card border border-line bg-card py-4">
                  <Text className="font-heading text-3xl text-ink">{s.v}</Text>
                  <Text className="font-body text-sm text-muted">{s.l}</Text>
                </View>
              ))}
            </Animated.View>

            {(checkins?.length ?? 0) === 0 && !error && (
              <View className="mt-6 items-center rounded-sheet bg-peach-soft p-6">
                <Sol size={90} level={1} />
                <Text className="mt-3 text-center font-heading text-xl text-ink">Your story starts with one check-in</Text>
                <View className="mt-4 self-stretch"><Button label="Check in now" onPress={() => router.push("/checkin")} /></View>
              </View>
            )}

            <Text className="mb-2 mt-6 font-heading text-xl text-ink">Milestones</Text>
            <Animated.View entering={rise(2)} className="flex-row flex-wrap justify-between gap-y-3">
              {badges.map((b) => (
                <View key={b.title} accessible accessibilityLabel={`${b.title}, ${b.got ? "earned" : "locked"}`} className={`w-[48.5%] flex-row items-center gap-3 rounded-card border p-3 ${b.got ? "border-sage/40 bg-sage-soft" : "border-line bg-card"}`}>
                  <View className={b.got ? "" : "opacity-30"}><Icon name={b.glyph} color={b.got ? colors.sageDark : colors.muted} size={26} filled={b.got} /></View>
                  <Text className={`flex-1 font-medium text-sm ${b.got ? "text-ink" : "text-muted"}`}>{b.title}</Text>
                </View>
              ))}
            </Animated.View>

            {noted.length > 0 && (
              <>
                <Text className="mb-2 mt-6 font-heading text-xl text-ink">Your notes</Text>
                <View className="gap-2">
                  {noted.map((c) => (
                    <View key={c.local_date} className="rounded-card border border-line bg-card p-4">
                      <Text className="font-bold text-xs text-muted">{new Date(`${c.local_date}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</Text>
                      <Text className="mt-1 font-body text-base leading-6 text-ink">{c.note}</Text>
                    </View>
                  ))}
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
