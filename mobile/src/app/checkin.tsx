import { Icon, type IconName } from "@/components/icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { Confetti, Button, Chip, PressScale, success, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { startChat } from "@/lib/chat";
import { localDate } from "@/lib/date";
import { MOODS } from "@/lib/moods";
import { colors } from "@/theme/tokens";

const EMOTIONS = ["calm", "grateful", "hopeful", "tired", "stressed", "anxious", "sad", "lonely", "irritable", "overwhelmed"];

export default function CheckIn() {
  const router = useRouter();
  const [mood, setMood] = useState<number | null>(null);
  const [emotions, setEmotions] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"form" | "saving" | "done">("form");
  const [error, setError] = useState(false);

  const save = async () => {
    setState("saving");
    setError(false);
    try {
      await api("/checkins", { method: "POST", body: { mood, emotions, note: note.trim() || undefined, local_date: localDate() } });
      success("streak");
      setState("done");
    } catch {
      setError(true);
      setState("form");
    }
  };

  if (state === "done") {
    return (
      <SafeAreaView className="flex-1 bg-cream">
        <ScrollView className="flex-1" contentContainerClassName="flex-grow items-center justify-center px-8 py-4">
          <Confetti />
          <Sol size={160} level={4} celebrate mood={mood} />
          <Animated.Text entering={ZoomIn.springify().stiffness(200).damping(24)} className="mt-8 text-center font-heading text-3xl text-ink">You showed up today.</Animated.Text>
          <Text className="mt-2 text-center font-body text-lg text-muted">That matters. +10 XP</Text>
        </ScrollView>
        <View className="gap-2 px-6 pb-6">
          <Button label="Talk to Sol about it" onPress={async () => { router.dismiss(); await startChat(router); }} />
          <Button variant="ghost" label="Done" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <View className="flex-row justify-end px-4 pt-1">
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} className="h-11 w-11 items-center justify-center">
            <Icon name="close" color={colors.muted} size={22} />
          </Pressable>
        </View>
        <ScrollView contentContainerClassName="px-6 pb-4" keyboardShouldPersistTaps="handled">
          <View className="items-center"><Sol size={128} mood={mood} /></View>
          <Text accessibilityRole="header" className="mt-2 text-center font-heading text-3xl leading-10 text-ink">How are you feeling right now?</Text>
          <Text className="mt-1 text-center font-body text-base text-muted">{mood === null ? "Tap the face that fits. There’s no wrong answer." : "Thanks for telling me."}</Text>
          <View className="mt-6 flex-row gap-2">
            {MOODS.map((m) => (
              <PressScale
                key={m.value}
                accessibilityLabel={m.label}
                accessibilityState={{ selected: mood === m.value }}
                onPress={() => { tap(); setMood(m.value); }}
                className={`min-h-[88px] flex-1 rounded-card border ${mood === m.value ? "border-sage-dark bg-sage-soft" : "border-line bg-card"}`}
              >
                <Text className="text-3xl">{m.face}</Text>
                <Text className="mt-1 text-center font-medium text-xs text-ink">{m.label}</Text>
              </PressScale>
            ))}
          </View>

          {mood !== null && (
            <Animated.View entering={FadeInDown.springify().stiffness(200).damping(24)}>
              <Text className="mt-8 font-heading text-2xl text-ink">What’s behind it?</Text>
              <Text className="mt-1 font-body text-sm text-muted">Pick any that fit.</Text>
              <View className="mt-3 flex-row flex-wrap gap-2">
                {EMOTIONS.map((e) => (
                  <Chip key={e} label={e} selected={emotions.includes(e)} onPress={() => setEmotions((p) => (p.includes(e) ? p.filter((x) => x !== e) : [...p, e]))} />
                ))}
              </View>
              <TextInput
                accessibilityLabel="Optional note"
                value={note}
                onChangeText={setNote}
                placeholder="Anything you want to remember? (optional)"
                placeholderTextColor={colors.muted}
                multiline
                maxLength={500}
                className="mt-6 min-h-[96px] rounded-card border border-line bg-card px-4 py-3 font-body text-base text-ink"
                textAlignVertical="top"
              />
            </Animated.View>
          )}
          {error && <Text accessibilityRole="alert" className="mt-3 font-body text-sm text-danger">Couldn’t save. The server may be waking up, so please try again.</Text>}
        </ScrollView>
        <View className="px-6 pb-6">
          <Button label="Save check-in" onPress={save} disabled={mood === null} loading={state === "saving"} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
