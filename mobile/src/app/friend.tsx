import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/icons";
import { Sol } from "@/components/sol";
import { CrisisCard } from "@/components/tool-cards";
import { Button, PressScale, rise, success, tap } from "@/components/ui";
import { EMPTY, hasCrisis, nextStep, prompt, reply, toNote, type Draft, type Step } from "@/lib/friend";
import { MOODS } from "@/lib/moods";
import { askSolAbout } from "@/lib/share-with-sol";
import { vault, vaultSupported } from "@/lib/vault";
import { colors } from "@/theme/tokens";

// Evening chat. Everything typed here stays on the phone unless the user taps "Ask Sol about this" and confirms.
export default function Friend() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("mood");
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [line] = useState(() => Math.floor(Math.random() * 3));

  const note = toNote(draft, new Date());

  const answer = (patch: Partial<Draft>) => {
    tap();
    setDraft((d) => ({ ...d, ...patch }));
    setText("");
    setStep((s) => nextStep(s));
  };

  const keep = async () => {
    if (!note || busy) return;
    setBusy(true);
    try {
      await vault.add(note);
      success();
      setSaved(true);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-row items-center px-2 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => router.back()} className="h-11 w-11 items-center justify-center">
          <Icon name="back" color={colors.ink} size={22} />
        </Pressable>
        <Text accessibilityRole="header" className="font-heading text-2xl text-ink">Evening chat</Text>
      </View>

      {!vaultSupported ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="lock" color={colors.muted} size={32} />
          <Text className="mt-4 text-center font-body text-base text-ink">The evening chat needs the phone app, because a browser can’t keep your answers private.</Text>
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" className="flex-1">
          <ScrollView contentContainerClassName="gap-4 px-5 pb-8 pt-2" keyboardShouldPersistTaps="handled">
            <Text className="font-body text-xs text-muted">Only on this phone. Sol doesn’t send anything you type here anywhere.</Text>

            <Animated.View key={step} entering={rise(0)} className="flex-row items-center gap-3 rounded-card bg-peach-soft p-4">
              <Sol size={56} level={1} mood={draft.mood} />
              <Text accessibilityLiveRegion="polite" className="flex-1 font-body text-lg leading-7 text-ink">
                {step === "done" ? reply(draft.mood, line) : prompt(step, draft.mood)}
              </Text>
            </Animated.View>

            {step === "mood" && (
              <View className="flex-row justify-between">
                {MOODS.map((m) => (
                  <PressScale
                    key={m.value}
                    accessibilityLabel={`${m.label} day`}
                    onPress={() => answer({ mood: m.value })}
                    className="min-h-[76px] w-[18%] rounded-card border border-line bg-card"
                  >
                    <Text className="text-2xl">{m.face}</Text>
                    <Text className="mt-1 font-medium text-xs text-ink">{m.label}</Text>
                  </PressScale>
                ))}
              </View>
            )}

            {(step === "best" || step === "weigh") && (
              <View className="gap-3">
                <TextInput
                  accessibilityLabel={step === "best" ? "Best part of your day" : "What is on your mind"}
                  value={text}
                  onChangeText={setText}
                  placeholder="Write as much or as little as you like"
                  placeholderTextColor={colors.muted}
                  multiline
                  maxLength={2000}
                  textAlignVertical="top"
                  className="min-h-[96px] rounded-card border border-line bg-card px-4 py-3 font-body text-base text-ink"
                />
                <Button label="Next" disabled={!text.trim()} onPress={() => answer(step === "best" ? { best: text } : { weigh: text })} />
                <Button variant="ghost" label="Skip this one" onPress={() => answer({})} />
              </View>
            )}

            {step === "done" && (
              <View className="gap-3">
                {hasCrisis(draft) && <CrisisCard />}
                {saved ? (
                  <>
                    <Text accessibilityLiveRegion="polite" className="font-body text-base text-ink">Saved in your private space.</Text>
                    <Button variant="soft" label="Open private space" onPress={() => router.replace("/private")} />
                    <Button variant="ghost" label="Done" onPress={() => router.back()} />
                  </>
                ) : note ? (
                  <>
                    <Button label="Keep this private" onPress={keep} loading={busy} />
                    <Button variant="soft" label="Ask Sol about this" onPress={() => askSolAbout(note, router)} />
                    <Button variant="ghost" label="Don’t save, I’m done" onPress={() => router.back()} />
                  </>
                ) : (
                  <Button variant="soft" label="Done" onPress={() => router.back()} />
                )}
                {error && <Text accessibilityRole="alert" className="font-body text-sm text-danger">Couldn’t save that. Please try again.</Text>}
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}
