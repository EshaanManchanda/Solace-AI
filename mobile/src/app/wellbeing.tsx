import { useRouter } from "expo-router";
import { useState } from "react";
import { Text, View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import { Button, Chip, Dots, success } from "@/components/ui";
import { api } from "@/lib/api";
import { localDate } from "@/lib/date";

// WHO-5 Well-Being Index (WHO, free to use). Each item 0-5; raw sum x 4 = 0-100.
const QUESTIONS = [
  "I have felt cheerful and in good spirits",
  "I have felt calm and relaxed",
  "I have felt active and vigorous",
  "I woke up feeling fresh and rested",
  "My daily life has been filled with things that interest me",
];
const OPTIONS = ["At no time", "Some of the time", "Less than half", "More than half", "Most of the time", "All of the time"];

export default function Wellbeing() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");

  const pick = (v: number) => {
    const next = [...answers.slice(0, step), v];
    setAnswers(next);
    if (step < QUESTIONS.length - 1) return setStep(step + 1);
    const s = next.reduce((a, b) => a + b, 0) * 4;
    setScore(s);
    save(s);
  };

  const save = (s: number) => {
    setState("saving");
    api("/profile", { method: "PUT", body: { wellbeing: { score: s, date: localDate() } } })
      .then(() => { success(); setState("idle"); })
      .catch(() => setState("error"));
  };

  if (score !== null) {
    return (
      <SafeAreaView className="flex-1 bg-cream">
        <ScrollView className="flex-1" contentContainerClassName="flex-grow items-center justify-center px-6 py-4">
          <Sol size={96} level={3} />
          <Text accessibilityRole="header" className="mt-6 text-center font-heading text-3xl text-ink">
            {score >= 50 ? "You’re doing okay" : "Thanks for being honest"}
          </Text>
          <Text className="mt-3 text-center font-body text-base leading-6 text-muted">
            {score >= 50
              ? "Your recent weeks look steady. Sol will keep this in mind."
              : "These weeks look heavy. Sol will go gently with you. If it stays like this, talking to a professional can really help."}
          </Text>
          {state === "error" && <Text className="mt-3 font-body text-sm text-danger">Couldn’t save your result. Tap to retry.</Text>}
        </ScrollView>
        <View className="gap-3 px-6 pb-6">
          {state === "error" && <Button variant="soft" label="Retry saving" onPress={() => save(score)} />}
          <Button label="Talk to Sol" onPress={() => router.replace("/(tabs)/sol")} />
          <Button variant="soft" label="Done" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="items-center px-6 pt-4"><Dots count={QUESTIONS.length} index={step} /></View>
      <ScrollView className="flex-1" contentContainerClassName="px-6 pb-4 pt-4">
        <View className="items-center"><Sol size={104} /></View>
        <Text className="mt-2 text-center font-body text-sm text-muted">Over the last two weeks…</Text>
        <Text accessibilityRole="header" className="mt-3 text-center font-heading text-2xl leading-9 text-ink">{QUESTIONS[step]}</Text>
        <View className="mt-8 flex-row flex-wrap justify-center gap-3">
          {OPTIONS.map((o, v) => (
            <Chip key={o} label={o} selected={answers[step] === v} onPress={() => pick(v)} />
          ))}
        </View>
      </ScrollView>
      <View className="px-6 pb-6"><Button variant="soft" label={step === 0 ? "Not now" : "Back"} onPress={() => (step === 0 ? router.back() : setStep(step - 1))} /></View>
    </SafeAreaView>
  );
}
