import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import { Button, Chip, Dots, tap } from "@/components/ui";
import { MOODS } from "@/lib/moods";
import { useSession } from "@/lib/session";
import { colors } from "@/theme/tokens";
import { Icon } from "@/components/icons";

const GOALS = ["Less stress", "Calm anxiety", "Better sleep", "Focus", "Feeling low", "Self-love", "Just curious"];
const TIMES = [
  { label: "Morning", value: "09:00" },
  { label: "Afternoon", value: "14:00" },
  { label: "Evening", value: "20:00" },
  { label: "Before bed", value: "22:00" },
];

export default function Questions() {
  const router = useRouter();
  const { finishOnboarding } = useSession();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [mood, setMood] = useState<number | null>(null);
  const [time, setTime] = useState<string | null>(null);

  const STEPS = 4;
  const can = [name.trim().length > 0, goals.length > 0, mood !== null, time !== null][step];
  const prompts = ["What should Sol call you?", "What brings you to Solace?", "How have you been feeling lately?", "When would you like a gentle daily check-in?"];

  const next = async () => {
    if (step < STEPS - 1) return setStep(step + 1);
    await finishOnboarding({ name: name.trim(), goals, mood, checkinTime: time });
    router.replace("/sign-in");
  };

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <View className="flex-row items-center justify-between px-6 pt-2">
          <Pressable accessibilityRole="button" accessibilityLabel="Back" disabled={step === 0} onPress={() => setStep(step - 1)} className="min-h-[44px] min-w-[44px] justify-center">
            <Icon name="back" color={step === 0 ? colors.cream : colors.ink} size={22} />
          </Pressable>
          <Dots count={STEPS} index={step} />
          <View className="w-11" />
        </View>
        <ScrollView contentContainerClassName="px-6 pt-6 pb-4" keyboardShouldPersistTaps="handled">
          <View className="items-center"><Sol size={96} level={step + 1} /></View>
          <Text accessibilityRole="header" className="mt-6 text-center font-heading text-3xl leading-10 text-ink">{prompts[step]}</Text>

          {step === 0 && (
            <TextInput
              accessibilityLabel="Your name"
              value={name}
              onChangeText={setName}
              placeholder="Your first name"
              placeholderTextColor={colors.muted}
              autoFocus
              returnKeyType="next"
              onSubmitEditing={() => can && next()}
              className="mt-8 min-h-[56px] rounded-card border border-line bg-card px-4 font-body text-lg text-ink"
            />
          )}
          {step === 1 && (
            <View className="mt-8 flex-row flex-wrap gap-3">
              {GOALS.map((g) => (
                <Chip key={g} label={g} selected={goals.includes(g)} onPress={() => setGoals((p) => (p.includes(g) ? p.filter((x) => x !== g) : [...p, g]))} />
              ))}
            </View>
          )}
          {step === 2 && (
            <View className="mt-8 flex-row gap-2">
              {MOODS.map((m) => (
                <Pressable
                  key={m.value}
                  accessibilityRole="button"
                  accessibilityLabel={m.label}
                  accessibilityState={{ selected: mood === m.value }}
                  onPress={() => { tap(); setMood(m.value); }}
                  className={`min-h-[84px] flex-1 items-center justify-center rounded-card border px-1 ${mood === m.value ? "border-sage-dark bg-sage-soft" : "border-line bg-card"}`}
                >
                  <Text className="text-3xl">{m.face}</Text>
                  <Text className="mt-1 text-center font-medium text-xs text-ink">{m.label}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {step === 3 && (
            <View className="mt-8 flex-row flex-wrap gap-3">
              {TIMES.map((t) => (
                <Chip key={t.value} label={t.label} selected={time === t.value} onPress={() => setTime(t.value)} />
              ))}
            </View>
          )}
        </ScrollView>
        <View className="px-6 pb-6">
          <Button label={step === STEPS - 1 ? "Continue" : "Next"} onPress={next} disabled={!can} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
