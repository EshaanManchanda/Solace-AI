import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/icons";
import { Chip, PressScale, rise } from "@/components/ui";
import { Sol } from "@/components/sol";
import { setAmbienceVolume, SOUNDS, type SoundId, startAmbience, stopAmbience } from "@/lib/ambience";
import { clampVolume, fmtRemaining, remainingMs } from "@/lib/sleep-timer";
import { colors } from "@/theme/tokens";

const TIMERS = [0, 15, 30, 60] as const; // minutes; 0 = off

export default function Calm() {
  const router = useRouter();
  const [playing, setPlaying] = useState<SoundId | null>(null);
  const [volume, setVolume] = useState(0.6);
  const [minutes, setMinutes] = useState<number>(0);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  // Leaving the screen stops the sound: nothing keeps playing in the background.
  useEffect(() => () => stopAmbience(), []);

  const stop = () => { stopAmbience(); setPlaying(null); setEndAt(null); setMinutes(0); };

  // The sleep timer compares against a timestamp each second, so it stays correct after the phone sleeps.
  useEffect(() => {
    if (!endAt) return;
    const t = setInterval(() => {
      setNow(Date.now());
      if (remainingMs(endAt, Date.now()) === 0) stop();
    }, 1000);
    return () => clearInterval(t);
  }, [endAt]);

  const toggle = (id: SoundId) => {
    if (playing === id) return stop();
    startAmbience(id, volume);
    setPlaying(id);
  };
  const nudge = (d: number) => { const v = clampVolume(volume, d); setVolume(v); setAmbienceVolume(v); };
  const pickTimer = (m: number) => { setMinutes(m); setNow(Date.now()); setEndAt(m && playing ? Date.now() + m * 60_000 : null); };

  const active = SOUNDS.find((s) => s.id === playing);

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-row items-center px-2 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => router.back()} className="h-11 w-11 items-center justify-center">
          <Icon name="back" color={colors.ink} size={22} />
        </Pressable>
        <Text accessibilityRole="header" className="font-heading text-2xl text-ink">Calm</Text>
      </View>

      <ScrollView contentContainerClassName="gap-3 px-5 pb-8 pt-2">
        <View className="items-center py-2">
          <Sol size={96} level={2} tint={active?.tint ?? 3} />
          <Text accessibilityLiveRegion="polite" className="mt-2 font-body text-base text-muted">
            {active ? `${active.label} is playing` : "Pick a sound to settle into"}
          </Text>
        </View>

        <PressScale
          accessibilityLabel="Meditation timer. A quiet timed sit"
          onPress={() => router.push("/meditate")}
          className="min-h-[64px] rounded-card border border-line bg-card"
          inner="flex-1 flex-row items-center gap-3 px-4"
        >
          <View className="flex-1">
            <Text className="font-medium text-base text-ink">Meditation timer</Text>
            <Text className="font-body text-sm text-muted">1 to 10 quiet minutes, with a soft chime</Text>
          </View>
          <Icon name="chevron" color={colors.muted} size={20} />
        </PressScale>

        <Text className="mt-1 font-heading text-xl text-ink">Nature sounds</Text>
        {SOUNDS.map((s, i) => {
          const on = playing === s.id;
          return (
            <Animated.View key={s.id} entering={rise(i)}>
              <PressScale
                accessibilityLabel={`${s.label}. ${on ? "Playing, tap to stop" : "Tap to play"}`}
                accessibilityState={{ selected: on }}
                onPress={() => toggle(s.id)}
                className={`min-h-[64px] rounded-card border ${on ? "border-sage-dark bg-sage-soft" : "border-line bg-card"}`}
                inner="flex-1 flex-row items-center gap-3 px-4"
              >
                <View className="flex-1">
                  <Text className="font-medium text-base text-ink">{s.label}</Text>
                  <Text className="font-body text-sm text-muted">{s.sub}</Text>
                </View>
                <Text className={`font-bold text-sm ${on ? "text-sage-dark" : "text-muted"}`}>{on ? "Stop" : "Play"}</Text>
              </PressScale>
            </Animated.View>
          );
        })}

        {playing && (
          <View className="mt-2 gap-3 rounded-card border border-line bg-card p-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-medium text-base text-ink">Volume</Text>
              <View className="flex-row items-center gap-2">
                <Pressable accessibilityRole="button" accessibilityLabel="Quieter" onPress={() => nudge(-0.1)} className="h-11 w-11 items-center justify-center rounded-full bg-sage-soft">
                  <Text className="font-bold text-xl text-sage-dark">−</Text>
                </Pressable>
                <Text accessibilityLabel={`Volume ${Math.round(volume * 100)} percent`} className="w-12 text-center font-body text-base text-ink">{Math.round(volume * 100)}%</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Louder" onPress={() => nudge(0.1)} className="h-11 w-11 items-center justify-center rounded-full bg-sage-soft">
                  <Text className="font-bold text-xl text-sage-dark">+</Text>
                </Pressable>
              </View>
            </View>
            <View>
              <Text className="mb-2 font-medium text-base text-ink">
                Sleep timer{endAt ? ` · ${fmtRemaining(remainingMs(endAt, now))} left` : ""}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {TIMERS.map((m) => (
                  <Chip key={m} label={m === 0 ? "Off" : `${m} min`} selected={minutes === m} onPress={() => pickTimer(m)} />
                ))}
              </View>
            </View>
          </View>
        )}

        <Text className="mt-2 font-body text-xs text-muted">Synthesized ambience made for Solace. Sound plays while this screen is open.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
