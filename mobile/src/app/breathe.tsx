import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, Text, useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import { Confetti, Button, success, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { playSound } from "@/lib/sound";
import { localDate } from "@/lib/date";

const CYCLES = 4;
const PHASES = [
  { label: "Breathe in", to: 1.55, ms: 4000 },
  { label: "Hold", to: 1.55, ms: 4000 },
  { label: "Breathe out", to: 1, ms: 4000 },
] as const;

export default function Breathe() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const box = Math.round(Math.min(288, width * 0.75, height * 0.4)); // the ring scales to fit short or narrow screens
  const scale = useSharedValue(1);
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0); // 0..CYCLES*3-1, then done
  const [saved, setSaved] = useState<"idle" | "ok" | "fail">("idle");
  const reduce = useReducedMotion();
  const total = CYCLES * PHASES.length;
  const done = started && step >= total;

  useEffect(() => {
    if (!started) return;
    if (step >= total) {
      success();
      api("/activities", { method: "POST", body: { type: "breathe", local_date: localDate() } })
        .then(() => setSaved("ok"))
        .catch(() => setSaved("fail"));
      return;
    }
    const p = PHASES[step % PHASES.length];
    tap();
    if (p.label !== "Hold") playSound("breathe");
    scale.value = reduce ? p.to : withTiming(p.to, { duration: p.ms, easing: Easing.inOut(Easing.sin) });
    const t = setTimeout(() => setStep((s) => s + 1), p.ms);
    return () => clearTimeout(t);
  }, [started, step, total, scale, reduce]);

  // Idle: a slow, gentle swell while "Ready?" shows. Setting scale in the phase effect cancels this on Begin.
  useEffect(() => {
    if (started || reduce) return;
    scale.value = withRepeat(withTiming(1.12, { duration: 2800, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [started, reduce, scale]);

  const orb = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const ring = useAnimatedStyle(() => ({ opacity: 0.15 + (scale.value - 1) * 0.5, transform: [{ scale: 1 + (scale.value - 1) * 0.9 }] }));
  const cycle = Math.min(Math.floor(step / PHASES.length) + 1, CYCLES);

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <ScrollView className="flex-1" contentContainerClassName="flex-grow items-center justify-center px-8 py-4">
        {done ? (
          <>
            <Confetti />
            <Sol size={160} level={4} celebrate />
            <Text className="mt-6 text-center font-heading text-3xl text-ink">Well done.</Text>
            <Text className="mt-2 text-center font-body text-lg text-muted">
              {saved === "fail" ? "Nice breathing. We couldn’t save it this time." : "+15 XP. Notice how your body feels now."}
            </Text>
          </>
        ) : (
          <>
            <View style={{ width: box, height: box }} className="items-center justify-center">
             <View style={{ transform: [{ scale: box / 288 }] }} className="h-72 w-72 items-center justify-center">
              <View pointerEvents="none" className="absolute h-60 w-60">
                <Animated.View style={ring}><View className="h-60 w-60 rounded-full bg-peach" /></Animated.View>
              </View>
              <Animated.View style={orb}>
                <View className="h-44 w-44 items-center justify-center rounded-full bg-sage/60">
                  <View className="h-32 w-32 rounded-full bg-sage-soft" />
                </View>
              </Animated.View>
             </View>
            </View>
            <Text accessibilityLiveRegion="polite" className="mt-10 font-heading text-4xl text-ink">
              {started ? PHASES[step % PHASES.length].label : "Ready?"}
            </Text>
            <Text className="mt-2 font-body text-base text-muted">
              {started ? `Cycle ${cycle} of ${CYCLES}` : `${CYCLES} slow cycles · about 1 minute`}
            </Text>
          </>
        )}
      </ScrollView>
      <View className="gap-2 px-6 pb-6">
        {!started && <Button label="Begin" onPress={() => setStarted(true)} />}
        <Button variant={done ? "primary" : "ghost"} label={done ? "Done" : "Close"} onPress={() => router.back()} />
      </View>
    </SafeAreaView>
  );
}
