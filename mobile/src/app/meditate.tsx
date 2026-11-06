import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/icons";
import { Sol } from "@/components/sol";
import { Button, Chip, success } from "@/components/ui";
import { SOUNDS, type SoundId, startAmbience, stopAmbience } from "@/lib/ambience";
import { fmtRemaining, remainingMs } from "@/lib/sleep-timer";
import { playSound } from "@/lib/sound";
import { colors } from "@/theme/tokens";

const MINUTES = [1, 3, 5, 10] as const;
type Phase = "setup" | "running" | "done";

// The orb drifts slowly in and out while you sit. Under reduced motion it stays still.
function BreathingOrb({ tint }: { tint: number }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (!reduce) s.value = withRepeat(withSequence(withTiming(1.12, { duration: 4000 }), withTiming(1, { duration: 4000 })), -1);
  }, [reduce, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={style}><Sol size={180} level={3} tint={tint} /></Animated.View>;
}

export default function Meditate() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("setup");
  const [minutes, setMinutes] = useState<number>(3);
  const [sound, setSound] = useState<SoundId | null>(null);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => () => stopAmbience(), []); // leaving the screen always silences it

  const finish = () => { stopAmbience(); success(); setPhase("done"); };

  // Compares against the end timestamp each second, so backgrounding the app can't make it drift.
  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => {
      setNow(Date.now());
      if (remainingMs(endAt, Date.now()) === 0) finish();
    }, 500);
    return () => clearInterval(t);
  }, [phase, endAt]);

  const begin = () => {
    playSound("chime");
    if (sound) startAmbience(sound, 0.5);
    setEndAt(Date.now() + minutes * 60_000);
    setNow(Date.now());
    setPhase("running");
  };
  const endEarly = () => { stopAmbience(); setPhase("setup"); };

  const tint = SOUNDS.find((x) => x.id === sound)?.tint ?? 4;

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-row items-center px-2 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => router.back()} className="h-11 w-11 items-center justify-center">
          <Icon name="back" color={colors.ink} size={22} />
        </Pressable>
        <Text accessibilityRole="header" className="font-heading text-2xl text-ink">Meditate</Text>
      </View>

      {phase === "setup" ? (
        <ScrollView contentContainerClassName="gap-4 px-5 pb-8 pt-2">
          <Text className="font-body text-base text-muted">Sit comfortably and let the time pass. A soft chime marks the start and the end.</Text>
          <Text className="font-heading text-xl text-ink">How long?</Text>
          <View className="flex-row flex-wrap gap-2">
            {MINUTES.map((m) => <Chip key={m} label={`${m} min`} selected={minutes === m} onPress={() => setMinutes(m)} />)}
          </View>
          <Text className="font-heading text-xl text-ink">With a sound?</Text>
          <View className="flex-row flex-wrap gap-2">
            <Chip label="Silence" selected={sound === null} onPress={() => setSound(null)} />
            {SOUNDS.map((x) => <Chip key={x.id} label={x.label} selected={sound === x.id} onPress={() => setSound(x.id)} />)}
          </View>
          <View className="mt-2"><Button label="Begin" onPress={begin} /></View>
        </ScrollView>
      ) : (
        <View className="flex-1 items-center justify-center gap-6 px-8">
          <BreathingOrb tint={tint} />
          {phase === "running" ? (
            <>
              <Text accessibilityLabel="Meditation in progress" className="font-heading text-6xl text-ink" style={{ fontVariant: ["tabular-nums"] }}>{fmtRemaining(remainingMs(endAt, now))}</Text>
              <Button variant="ghost" label="End early" onPress={endEarly} />
            </>
          ) : (
            <>
              <Text accessibilityLiveRegion="polite" className="text-center font-heading text-3xl text-ink">Well done.</Text>
              <Text className="text-center font-body text-base text-muted">You gave yourself {minutes} quiet {minutes === 1 ? "minute" : "minutes"}.</Text>
              <View className="self-stretch gap-2">
                <Button label="Sit again" onPress={() => setPhase("setup")} />
                <Button variant="ghost" label="Done" onPress={() => router.back()} />
              </View>
            </>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}
