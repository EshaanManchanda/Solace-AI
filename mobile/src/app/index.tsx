import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import { warmUp } from "@/lib/api";
import { useSession } from "@/lib/session";
import { orb } from "@/theme/tokens";

/** Splash: introduces Sol + the mission, wakes the server, then routes by state. */
export default function Splash() {
  const router = useRouter();
  const { ready, onboarded, session, preview } = useSession();
  // The splash orb drifts through every mood colour; held on the warm default under reduced motion.
  const reduce = useReducedMotion();
  const [tint, setTint] = useState(3);
  useEffect(() => {
    if (reduce) return;
    const order = [5, 4, 2, 1, 3];
    let i = 0;
    const id = setInterval(() => setTint(order[i++ % order.length]), 450);
    return () => clearInterval(id);
  }, [reduce]);

  // Slow breathing pulse (4.8 s in+out); static under reduced motion.
  const breath = useSharedValue(0);
  useEffect(() => {
    if (!reduce) breath.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduce, breath]);
  // Footer cue flips with each half of the breath (in 2.4 s, out 2.4 s).
  const [inhale, setInhale] = useState(true);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setInhale((v) => !v), 2400);
    return () => clearInterval(id);
  }, [reduce]);
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.07 * breath.value }] }));

  useEffect(() => warmUp(), []);

  const halo = useAnimatedStyle(() => ({
    opacity: 0.35 + 0.45 * breath.value,
    transform: [{ scale: 1 + 0.12 * breath.value }],
  }));

  const go = useCallback(() => {
    router.replace(!onboarded ? "/intro" : session || preview ? "/(tabs)/home" : "/sign-in");
  }, [onboarded, session, preview, router]);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(go, 3000);
    return () => clearTimeout(t);
  }, [ready, go]);

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <Pressable
        onPress={ready ? go : undefined}
        accessibilityRole="button"
        accessibilityLabel="Solace, a gentle companion for your everyday wellbeing. Tap to continue."
        className="flex-1 items-center justify-center px-8"
      >
        <Animated.View entering={FadeIn.duration(900)} className="items-center justify-center">
          <View pointerEvents="none" style={{ position: "absolute", width: 270, height: 270 }}>
            <Animated.View style={halo}>
              <View style={{ width: 270, height: 270, borderRadius: 135, backgroundColor: orb[tint as 1 | 2 | 3 | 4 | 5].light }} />
            </Animated.View>
          </View>
          <Animated.View style={pulse}>
            <Sol size={180} level={2} tint={tint} />
          </Animated.View>
        </Animated.View>
        <Animated.Text entering={FadeInDown.delay(500).duration(700)} className="mt-8 font-heading text-5xl text-ink" accessibilityRole="header">
          Solace
        </Animated.Text>
        <Animated.Text
          entering={FadeInDown.delay(900).duration(700)}
          className="mt-3 text-center font-body text-lg leading-7 text-muted"
        >
          A gentle companion for your everyday wellbeing.
        </Animated.Text>
        <Animated.Text
          entering={FadeInDown.delay(1300).duration(700)}
          className="mt-4 text-center font-body text-sm leading-6 text-muted"
        >
          Check in with your mood, breathe, and talk things through with Sol, at your own pace.
        </Animated.Text>
      </Pressable>
      <Animated.Text
        key={inhale ? "in" : "out"}
        entering={FadeIn.duration(500)}
        className="pb-6 text-center font-body text-sm text-muted"
      >
        {reduce ? "Take a breath. You’re here." : inhale ? "Breathe in…" : "Breathe out…"}
      </Animated.Text>
    </SafeAreaView>
  );
}
