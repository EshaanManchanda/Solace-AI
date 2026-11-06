import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown, useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import { warmUp } from "@/lib/api";
import { useSession } from "@/lib/session";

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

  useEffect(() => warmUp(), []);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      router.replace(!onboarded ? "/intro" : session || preview ? "/(tabs)/home" : "/sign-in");
    }, 2200);
    return () => clearTimeout(t);
  }, [ready, onboarded, session, preview, router]);

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 items-center justify-center px-8">
        <Animated.View entering={FadeIn.duration(900)}>
          <Sol size={180} level={2} tint={tint} />
        </Animated.View>
        <Animated.Text entering={FadeInDown.delay(500).duration(700)} className="mt-8 font-heading text-5xl text-ink">
          Solace
        </Animated.Text>
        <Animated.Text
          entering={FadeInDown.delay(900).duration(700)}
          className="mt-3 text-center font-body text-lg leading-7 text-muted"
        >
          A gentle companion for your everyday wellbeing.
        </Animated.Text>
      </View>
      <Text className="pb-6 text-center font-body text-xs text-muted">Take a breath. You’re here.</Text>
    </SafeAreaView>
  );
}
