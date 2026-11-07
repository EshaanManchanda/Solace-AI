import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon, type IconName } from "@/components/icons";
import { Sol } from "@/components/sol";
import { Button, Chip, DemoPill, PressScale, Skeleton, rise, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { startChat } from "@/lib/chat";
import { type Cheer, isLow, loadCheers, pick } from "@/lib/cheers";
import { localDate } from "@/lib/date";
import { MOODS } from "@/lib/moods";
import { K_ANSWERS, K_MOOD } from "@/lib/session";
import { vaultSupported } from "@/lib/vault";
import { colors } from "@/theme/tokens";

type Entry = { mood: number; emotions: string[]; note?: string | null; local_date: string };
type Stats = { level: number; streak: number; checkedInToday: boolean };


function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function suggestion(h: number, checkedIn: boolean) {
  if (!checkedIn) return { text: "Start with a quick check-in. It takes under a minute.", cta: "Check in", to: "/checkin" as const };
  if (h >= 20) return { text: "Winding down? A few slow breaths can help you sleep.", cta: "Breathe", to: "/breathe" as const };
  return { text: "Want to talk through your day with Sol?", cta: "Talk to Sol", to: "chat" as const };
}

/** One gentle flame flicker on mount, then still. Static under reduced motion. */
function Flame() {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    s.value = withSequence(withTiming(1.12, { duration: 650 }), withTiming(0.94, { duration: 500 }), withTiming(1, { duration: 400 }));
  }, [reduce, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={style}><Icon name="flame" color={colors.blush} size={22} filled /></Animated.View>;
}

/** Counts 0 -> target in 14 short steps on the first Home view of a session; later views show the value. */
let counted = false;
function useCountUp(target: number) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (reduce || target === 0 || counted) { setV(target); return; }
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setV(Math.round(target * Math.min(1, i / 14)));
      if (i >= 14) { clearInterval(id); counted = true; }
    }, 45);
    return () => clearInterval(id);
  }, [target, reduce]);
  return reduce || counted ? target : v; // no one-frame "0" when the count is skipped
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00`) - Date.parse(`${a}T12:00:00`)) / 86400000);

const enter = rise;
const K_WB_SNOOZE = "solace.wellbeingSnoozed";

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [offline, setOffline] = useState(false);
  const [mood, setMood] = useState<number | null>(null);
  const [week, setWeek] = useState<Record<string, Entry>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [cheer, setCheer] = useState<Cheer | null>(null);
  const [wbDue, setWbDue] = useState(false);
  const cheerMood = useRef<number | null>(null); // the mood the current line was picked for

  const load = useCallback(() => {
    setOffline(false);
    api<Stats>(`/stats?today=${localDate()}`)
      .then(setStats)
      .catch(() => setOffline(true));
  }, []);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(K_ANSWERS).then((r) => r && setName(JSON.parse(r).name ?? "")).catch(() => {});
      // Latest check-in (within 2 days) tints Sol and picks a matching line; presets, or Gemini lines once there is history.
      api<Entry[]>("/checkins?days=7")
        .then(async (rows) => {
          setWeek(Object.fromEntries(rows.map((r) => [r.local_date, r]).reverse()));
          const last = rows[0];
          const m = last && daysBetween(last.local_date, localDate()) <= 2 ? last.mood : null;
          setMood(m);
          (m ? AsyncStorage.setItem(K_MOOD, String(m)) : AsyncStorage.removeItem(K_MOOD)).catch(() => {});
          // a line picked for another mood must not sit next to the new orb while the new lines load
          if (cheerMood.current !== m) { setCheer(null); cheerMood.current = m; }
          if (!m) return;
          const lines = await loadCheers(m, last.emotions ?? []);
          setCheer((prev) => pick(lines, prev?.text));
        })
        .catch(() => {});
      // Offer the WHO-5 check when there is no score, or it is 14+ days old, unless snoozed in the last 7 days.
      Promise.all([api<{ wellbeing?: { date: string } }>("/profile"), AsyncStorage.getItem(K_WB_SNOOZE).catch(() => null)])
        .then(([p, snoozed]) => {
          const old = !p.wellbeing || daysBetween(p.wellbeing.date, localDate()) >= 14;
          setWbDue(old && !(snoozed && daysBetween(snoozed, localDate()) < 7));
        })
        .catch(() => setWbDue(false));
      load();
    }, [load]),
  );

  const lastEntry = Object.values(week).sort((a, b) => b.local_date.localeCompare(a.local_date))[0];
  const felt = lastEntry?.emotions?.slice(0, 2).join(" and ");
  const ago = lastEntry ? daysBetween(lastEntry.local_date, localDate()) : 9;
  const subtitle = stats?.checkedInToday
    ? "You’ve checked in today. Lovely."
    : felt && ago >= 1 && ago <= 2
      ? `${ago === 1 ? "Yesterday" : "A couple of days ago"} you felt ${felt}. How is today?`
      : "How is your heart today?";
  const streakN = useCountUp(stats?.streak ?? 0);
  const loading = !stats && !offline;
  const low = mood !== null && isLow(mood);
  const tip = low && stats?.checkedInToday ? { text: "Be gentle with yourself today. A few slow breaths can help.", cta: "Breathe together", to: "/breathe" as const } : suggestion(new Date().getHours(), !!stats?.checkedInToday);
  // The suggestion card is the one primary action; tiles cover everything else.
  const actions = [
    { label: "Check in", glyph: "edit" as IconName, to: "/checkin" as const },
    { label: "Breathe", glyph: "wind" as IconName, to: "/breathe" as const },
    { label: "Talk to Sol", glyph: "chat" as IconName, to: "chat" as const },
    { label: "Resources", glyph: "book" as IconName, to: "/resources" as const },
  ].filter((a) => a.to !== tip.to);

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
      <ScrollView contentContainerClassName="px-5 pb-8 pt-4" showsVerticalScrollIndicator={false}>
        <Text accessibilityRole="header" className="font-heading text-3xl text-ink">
          {greeting()}
          {name ? `, ${name}` : ""}
        </Text>
        <Text className="mt-1 font-body text-base text-muted">
          {subtitle}
        </Text>
        <DemoPill />

        {loading ? (
          <View accessibilityLabel="Loading your progress" className="mt-5"><Skeleton className="h-36 rounded-sheet" /></View>
        ) : offline || !stats ? (
          <Animated.View entering={enter(0)} className="mt-5 items-center rounded-sheet bg-card p-5">
            <Sol size={72} level={1} />
            <Text accessibilityRole="alert" className="mt-3 text-center font-body text-base text-ink">Can’t load your progress right now.</Text>
            <View className="mt-3 self-stretch"><Button variant="soft" label="Try again" onPress={load} /></View>
          </Animated.View>
        ) : (
          <Animated.View entering={enter(0)} className="mt-5 flex-row items-center gap-4 rounded-sheet bg-card p-5">
            <Sol size={104} level={stats.level} mood={mood} />
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5">
                <Flame />
                <Text accessibilityLabel={stats.streak === 0 ? "Start a streak today" : `${stats.streak}-day streak`} className="shrink font-heading text-2xl text-ink">
                  {stats.streak === 0 ? "Start a streak today" : `${streakN}-day streak`}
                </Text>
              </View>
            </View>
          </Animated.View>
        )}

        {stats && !offline && (
          <Animated.View entering={enter(0)} className="mt-3 flex-row rounded-card border border-line bg-card px-4 py-3" accessibilityLabel="Your last 7 days">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date();
              d.setDate(d.getDate() - (6 - i));
              const key = localDate(d);
              const e = week[key];
              const m = MOODS.find((x) => x.value === e?.mood);
              const isToday = i === 6;
              const day = d.toLocaleDateString(undefined, { weekday: "long" });
              const press = m ? () => { tap(); setOpen(open === key ? null : key); } : isToday ? () => { tap(); router.push("/checkin"); } : undefined;
              return (
                <PressScale key={i} disabled={!press} onPress={press ?? (() => {})} accessibilityLabel={`${day}: ${m?.label ?? (isToday ? "no check-in yet. Check in now" : "no check-in")}`} className="min-h-[44px] flex-1 items-center gap-1 px-0.5" inner="items-center gap-1">
                  <Text className="font-body text-xs text-muted">{d.toLocaleDateString(undefined, { weekday: "narrow" })}</Text>
                  <View className={`h-9 w-9 items-center justify-center rounded-full ${m ? (open === key ? "bg-peach" : "bg-peach-soft") : isToday ? "border border-dashed border-sage" : "border border-dashed border-line"}`}>
                    {m ? <Text className="text-lg">{m.face}</Text> : isToday ? <Text className="font-medium text-lg text-sage">+</Text> : null}
                  </View>
                </PressScale>
              );
            })}
          </Animated.View>
        )}
        {open && week[open] && (
          <View className="mt-2 rounded-card bg-peach-soft px-4 py-3">
            <Text className="font-medium text-sm text-ink">
              {new Date(`${open}T12:00:00`).toLocaleDateString(undefined, { weekday: "long" })} · {MOODS.find((x) => x.value === week[open].mood)?.label}
              {week[open].emotions?.length ? ` · ${week[open].emotions.join(", ")}` : ""}
            </Text>
            {!!week[open].note && <Text className="mt-1 font-body text-sm text-muted">{week[open].note}</Text>}
          </View>
        )}

        <Animated.View entering={enter(1)} className="mt-5 rounded-sheet bg-peach-soft p-5">
          <Text className="font-bold text-xs tracking-widest text-muted">{cheer ? "SOL SAYS" : "SOL SUGGESTS"}</Text>
          <Text accessibilityLiveRegion="polite" className="mt-2 font-body text-lg leading-7 text-ink">{cheer?.text ?? tip.text}</Text>
          {cheer?.source === "ai" && <Text className="mt-1 font-body text-xs text-muted">Written by Sol from your check-ins</Text>}
          <View className="mt-3 self-start"><Button label={tip.cta} onPress={() => (tip.to === "chat" ? startChat(router) : router.push(tip.to))} /></View>
        </Animated.View>

        <Animated.View entering={enter(3)} className="mt-5 flex-row flex-wrap justify-between gap-y-3">
          {actions.map((a) => (
            <PressScale
              key={a.label}
              accessibilityLabel={a.label}
              onPress={() => { tap(); if (a.to === "chat") startChat(router); else router.push(a.to); }}
              className="min-h-[88px] w-[31.5%] rounded-card border border-line bg-card"
            >
              <Icon name={a.glyph} color={colors.sageDark} size={26} />
              <Text className="mt-1 text-center font-medium text-sm text-ink">{a.label}</Text>
            </PressScale>
          ))}
        </Animated.View>

        {wbDue && !offline && stats?.checkedInToday && (
          <Animated.View entering={enter(4)} className="mt-5 rounded-card border border-line bg-card p-4">
            <Text className="font-medium text-base text-ink">How have the last two weeks been?</Text>
            <Text className="mt-1 font-body text-sm text-muted">A 1-minute check helps Sol support you better.</Text>
            <View className="mt-3 flex-row flex-wrap gap-2">
              <Chip label="Take the check" selected={false} onPress={() => router.push("/wellbeing")} />
              <Chip label="Not now" selected={false} onPress={() => { setWbDue(false); AsyncStorage.setItem(K_WB_SNOOZE, localDate()).catch(() => {}); }} />
            </View>
          </Animated.View>
        )}

        {vaultSupported && (
          <Animated.View entering={enter(5)} className="mt-5">
            <PressScale accessibilityLabel="Evening chat. Tell Sol about your day, privately" onPress={() => { tap(); router.push("/friend"); }} className="min-h-[72px] rounded-card border border-line bg-card" inner="flex-1 flex-row items-center gap-3 px-4">
              <Icon name="lock" color={colors.sageDark} size={22} />
              <View className="flex-1">
                <Text className="font-medium text-base text-ink">How was your day?</Text>
                <Text className="font-body text-sm text-muted">Tell Sol. It stays on this phone.</Text>
              </View>
              <Icon name="chevron" color={colors.muted} size={20} />
            </PressScale>
          </Animated.View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}
