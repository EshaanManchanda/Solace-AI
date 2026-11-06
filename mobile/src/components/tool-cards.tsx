import { useRouter } from "expo-router";
import { Linking, Text, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { Button } from "./ui";

function Card({ tone = "sage", children }: { tone?: "sage" | "peach"; children: React.ReactNode }) {
  return (
    <Animated.View
      entering={FadeInUp.duration(300)}
      className={`gap-2 rounded-card border p-4 ${tone === "sage" ? "border-sage/40 bg-sage-soft" : "border-peach/60 bg-peach-soft"}`}
    >
      {children}
    </Animated.View>
  );
}

export function BreathingCard({ reason }: { reason?: string }) {
  const router = useRouter();
  return (
    <Card>
      <Text className="font-heading text-xl text-ink">A few slow breaths</Text>
      {!!reason && <Text className="font-body text-base text-ink">{reason}</Text>}
      <Text className="font-body text-sm text-muted">4 gentle cycles · about 1 minute</Text>
      <View className="mt-1"><Button label="Start breathing" onPress={() => router.push("/breathe")} /></View>
    </Card>
  );
}

export function AffirmationCard({ affirmation }: { affirmation: string }) {
  return (
    <Card tone="peach">
      <Text className="font-body text-xs uppercase tracking-widest text-muted">For you</Text>
      <Text className="font-heading text-xl leading-7 text-ink">“{affirmation}”</Text>
    </Card>
  );
}

export function ReflectionCard({ prompt }: { prompt: string }) {
  return (
    <Card tone="peach">
      <Text className="font-body text-xs uppercase tracking-widest text-muted">A gentle prompt</Text>
      <Text className="font-body text-base leading-6 text-ink">{prompt}</Text>
      <Text className="font-body text-sm text-muted">Reply whenever you’re ready.</Text>
    </Card>
  );
}

export function CrisisCard() {
  return (
    <Card tone="peach">
      <Text className="font-heading text-xl text-ink">You’re not alone</Text>
      <Text className="font-body text-base text-ink">Tele-MANAS offers free, confidential support, 24/7.</Text>
      <View className="mt-1 gap-2">
        <Button label="Call 14416" onPress={() => Linking.openURL("tel:14416")} />
        <Button variant="soft" label="Emergency: 112" onPress={() => Linking.openURL("tel:112")} />
      </View>
    </Card>
  );
}
