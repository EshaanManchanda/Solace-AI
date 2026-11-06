import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { Button, success, tap } from "./ui";
import { api } from "@/lib/api";
import { localDate } from "@/lib/date";

/** useState that survives reloads, keyed by the tool call id. ponytail: per-device only; move to the DB if cross-device matters. */
function usePersisted<T>(key: string | undefined, initial: T) {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    if (!key) return;
    AsyncStorage.getItem(`solace.card.${key}`).then((r) => r && setV(JSON.parse(r))).catch(() => {});
  }, [key]);
  const set = (next: T) => {
    setV(next);
    if (key) AsyncStorage.setItem(`solace.card.${key}`, JSON.stringify(next)).catch(() => {});
  };
  return [v, set] as const;
}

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

export function ChallengeCard({ id, title, detail }: { id?: string; title: string; detail: string }) {
  const [saved, setSaved] = usePersisted(id, false);
  const [busy, setBusy] = useState<"idle" | "saving" | "error">("idle");
  const state = saved ? "done" : busy;
  const done = () => {
    setBusy("saving");
    api("/activities", { method: "POST", body: { type: "challenge", local_date: localDate() } })
      .then(() => { success(); setSaved(true); })
      .catch(() => setBusy("error"));
  };
  return (
    <Card>
      <Text className="font-body text-xs uppercase tracking-widest text-muted">Today’s tiny challenge</Text>
      <Text className="font-heading text-xl text-ink">{title}</Text>
      <Text className="font-body text-base leading-6 text-ink">{detail}</Text>
      {state === "done" ? (
        <Text accessibilityLiveRegion="polite" className="font-medium text-base text-sage-dark">Done. +15 XP</Text>
      ) : (
        <View className="mt-1">
          <Button label={state === "saving" ? "Saving…" : state === "error" ? "Couldn’t save. Try again" : "I did it"} onPress={done} disabled={state === "saving"} />
        </View>
      )}
    </Card>
  );
}

export function PlanCard({ id, title, steps }: { id?: string; title: string; steps: string[] }) {
  const [ticked, setTicked] = usePersisted<number[]>(id, []);
  return (
    <Card tone="peach">
      <Text className="font-body text-xs uppercase tracking-widest text-muted">A gentle plan</Text>
      <Text className="font-heading text-xl text-ink">{title}</Text>
      {steps.map((st, i) => {
        const on = ticked.includes(i);
        return (
          <Pressable
            key={i}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={st}
            onPress={() => { tap(); setTicked(on ? ticked.filter((x) => x !== i) : [...ticked, i]); }}
            className="min-h-[44px] flex-row items-center gap-3"
          >
            <View className={`h-6 w-6 items-center justify-center rounded-full border ${on ? "border-sage-dark bg-sage-dark" : "border-line bg-card"}`}>
              {on && <Text className="text-xs text-card">✓</Text>}
            </View>
            <Text className={`flex-1 font-body text-base leading-6 ${on ? "text-muted line-through" : "text-ink"}`}>{st}</Text>
          </Pressable>
        );
      })}
    </Card>
  );
}

export function WellbeingCard({ reason }: { reason?: string }) {
  const router = useRouter();
  return (
    <Card>
      <Text className="font-heading text-xl text-ink">A 1-minute wellbeing check</Text>
      {!!reason && <Text className="font-body text-base text-ink">{reason}</Text>}
      <Text className="font-body text-sm text-muted">5 quick questions. Helps Sol support you better.</Text>
      <View className="mt-1"><Button label="Take the check" onPress={() => router.push("/wellbeing")} /></View>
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
