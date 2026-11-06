import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/icons";
import { Sol } from "@/components/sol";
import { CrisisCard } from "@/components/tool-cards";
import { Button, Skeleton } from "@/components/ui";
import { isCrisis } from "@/lib/crisis";
import { askSolAbout } from "@/lib/share-with-sol";
import { vault, vaultInsecureDev, vaultSupported } from "@/lib/vault";
import type { Entry } from "@/lib/vault-core";
import { colors } from "@/theme/tokens";

// Sol's replies in here are fixed lines on the phone. Nothing typed in this screen is ever sent anywhere.
const REPLIES = [
  "Thank you for trusting this space with that.",
  "I’m glad you put it into words. It’s safe here.",
  "That sounds like a lot to carry. I’m here, and it stays here.",
  "Noted, just for you. Be gentle with yourself today.",
];

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function PrivateSpace() {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [reply, setReply] = useState<string | null>(null);
  const [crisis, setCrisis] = useState(false);

  const load = useCallback(() => {
    vault
      .list()
      .then((e) => { setEntries(e); setError(false); })
      .catch(() => { setError(true); setEntries([]); });
  }, []);
  useEffect(() => {
    if (vaultSupported) load();
  }, [load]);

  const save = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const saved = text;
      await vault.add(saved);
      setCrisis(isCrisis(saved));
      setReply(REPLIES[Math.floor(Math.random() * REPLIES.length)]);
      setText("");
      setError(false);
      load();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const remove = (e: Entry) =>
    Alert.alert("Delete this note?", "It will be erased from this phone and can’t be recovered.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => vault.remove(e.id).then(load).catch(() => setError(true)) },
    ]);

  const wipe = () =>
    Alert.alert("Delete everything?", "All private notes and the key that protects them will be erased from this phone. This can’t be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete everything",
        style: "destructive",
        onPress: () => vault.wipe().then(() => { setReply(null); setCrisis(false); load(); }).catch(() => setError(true)),
      },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-row items-center px-2 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => router.back()} className="h-11 w-11 items-center justify-center">
          <Icon name="back" color={colors.ink} size={22} />
        </Pressable>
        <Text accessibilityRole="header" className="font-heading text-2xl text-ink">Private space</Text>
      </View>

      {!vaultSupported ? (
        <View className="flex-1 items-center justify-center px-8">
          <Icon name="lock" color={colors.muted} size={32} />
          <Text className="mt-4 text-center font-body text-base text-ink">The private space needs the phone app, because a browser can’t keep the key safe.</Text>
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" className="flex-1">
          <ScrollView contentContainerClassName="gap-3 px-5 pb-8 pt-2" keyboardShouldPersistTaps="handled">
            <View className="rounded-card bg-sage-soft p-4">
              <View className="flex-row items-center gap-2">
                <Icon name="lock" color={colors.sageDark} size={20} />
                <Text className="font-medium text-base text-ink">Only on this phone</Text>
              </View>
              <Text className="mt-1 font-body text-sm text-ink">Encrypted here and never sent anywhere, not even to Sol’s AI. Nobody else can read it.</Text>
              <Text className="mt-1 font-body text-xs text-muted">There’s no backup: if you uninstall the app or lose this phone, these notes are gone.</Text>
            </View>

            {vaultInsecureDev && <Text className="font-body text-xs text-danger">Dev build in a browser: the key is stored next to the data, so this is NOT secure. Real phones use the secure keystore.</Text>}
            <TextInput
              accessibilityLabel="Write a private note"
              value={text}
              onChangeText={setText}
              placeholder="Write anything. It stays here."
              placeholderTextColor={colors.muted}
              multiline
              maxLength={10000}
              textAlignVertical="top"
              className="min-h-[120px] rounded-card border border-line bg-card px-4 py-3 font-body text-base text-ink"
            />
            <Button label="Save privately" onPress={save} loading={busy} disabled={!text.trim()} />
            {error && <Text accessibilityRole="alert" className="font-body text-sm text-danger">Couldn’t save or read your notes. Please try again.</Text>}

            {reply && (
              <View accessibilityLiveRegion="polite" className="flex-row items-center gap-3 rounded-card bg-peach-soft p-3">
                <Sol size={44} level={1} />
                <Text className="flex-1 font-body text-base text-ink">{reply}</Text>
              </View>
            )}
            {crisis && <CrisisCard />}

            <Text className="mt-3 font-heading text-xl text-ink">Your notes</Text>
            {entries === null ? (
              <View accessibilityLabel="Loading your notes" className="gap-2">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </View>
            ) : entries.length === 0 ? (
              <Text className="font-body text-base text-muted">Nothing here yet. This space is just for you.</Text>
            ) : (
              entries.map((e) => (
                <View key={e.id} className="rounded-card border border-line bg-card p-4">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-bold text-xs text-muted">{when(e.at)}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Delete this note" hitSlop={8} onPress={() => remove(e)} className="h-11 w-11 items-center justify-center">
                      <Icon name="trash" color={colors.muted} size={20} />
                    </Pressable>
                  </View>
                  <Text className="font-body text-base leading-6 text-ink">{e.text}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Ask Sol about this note" onPress={() => askSolAbout(e.text, router)} className="mt-2 min-h-[44px] self-start justify-center">
                    <Text className="font-medium text-sm text-sage-dark">Ask Sol about this</Text>
                  </Pressable>
                </View>
              ))
            )}
            {!!entries?.length && <Button variant="ghost" label="Delete everything" onPress={wipe} />}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}
