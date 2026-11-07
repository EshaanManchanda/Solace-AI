import { Icon, type IconName } from "@/components/icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import { api } from "@/lib/api";
import { K_ANSWERS, useSession } from "@/lib/session";
import { getSoundOn, setSoundOn } from "@/lib/sound";
import { supabase } from "@/lib/supabase";
import { vault } from "@/lib/vault";
import { Chip, Toggle, tap } from "@/components/ui";
import { colors } from "@/theme/tokens";

function Row({ glyph, title, sub, onPress }: { glyph: IconName; title: string; sub: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => { tap(); onPress(); }} className="min-h-[68px] flex-row items-center gap-4 rounded-card border border-line bg-card px-4 active:opacity-70">
      <Icon name={glyph} color={colors.sageDark} size={24} />
      <View className="flex-1 py-3">
        <Text className="font-medium text-base text-ink">{title}</Text>
        <Text className="font-body text-sm text-muted">{sub}</Text>
      </View>
      <Icon name="chevron" color={colors.muted} size={20} />
    </Pressable>
  );
}

export default function Me() {
  const router = useRouter();
  const { session } = useSession();
  const [name, setName] = useState("");
  const [memory, setMemory] = useState<boolean | null>(null); // null until the server answers, so the switch never shows a guess
  const [memoryFailed, setMemoryFailed] = useState(false);
  const [sound, setSound] = useState(true);
  const [style, setStyle] = useState<"gentle" | "direct">("gentle");

  useEffect(() => {
    getSoundOn().then(setSound);
    AsyncStorage.getItem(K_ANSWERS).then((r) => r && setName(JSON.parse(r).name ?? "")).catch(() => {});
    loadMemory();
  }, []);

  const loadMemory = () => {
    setMemoryFailed(false);
    // memory_consent defaults to on for a profile that has never saved a choice
    api<{ memory_consent?: boolean; style?: "gentle" | "direct" }>("/profile").then((p) => { setMemory(p.memory_consent !== false); if (p.style) setStyle(p.style); }).catch(() => setMemoryFailed(true));
  };

  const toggleSound = (v: boolean) => {
    setSound(v);
    setSoundOn(v);
  };

  const pickStyle = (v: "gentle" | "direct") => {
    const prev = style;
    setStyle(v);
    api("/profile", { method: "PUT", body: { style: v } }).catch(() => { setStyle(prev); Alert.alert("Couldn’t save that", "Please try again."); });
  };

  const toggleMemory = (v: boolean) => {
    setMemory(v);
    api("/profile", { method: "PUT", body: { memory_consent: v } }).catch(() => { setMemory(!v); Alert.alert("Couldn’t save that", "Please try again."); });
  };

  const clearMemory = () => {
    const tell = (t: string, m: string) => (Platform.OS === "web" ? window.alert(`${t}

${m}`) : Alert.alert(t, m));
    const run = () =>
      api("/memory", { method: "DELETE" })
        .then(() => tell("Done", "Sol no longer remembers your chats or wellbeing check."))
        .catch(() => tell("Couldn’t clear that", "Please try again."));
    const msg = "This deletes all your chats with Sol and your wellbeing check. Your check-ins, streak and XP stay.";
    // Alert buttons don't work on react-native-web
    if (Platform.OS === "web") { if (window.confirm(`Clear what Sol remembers?

${msg}`)) run(); return; }
    Alert.alert("Clear what Sol remembers?", msg, [{ text: "Cancel", style: "cancel" }, { text: "Clear", style: "destructive", onPress: run }]);
  };

  // Store rule: in-app account deletion. Server first (so a failure leaves everything intact), then the on-device vault.
  const deleteAccount = () => {
    const tell = (t: string, m: string) => (Platform.OS === "web" ? window.alert(`${t}\n\n${m}`) : Alert.alert(t, m));
    const run = async () => {
      try {
        await api("/account", { method: "DELETE" });
      } catch {
        return tell("Couldn’t delete your account", "Nothing was deleted. Please check your connection and try again.");
      }
      await vault.wipe().catch(() => {});
      await AsyncStorage.clear().catch(() => {});
      await supabase?.auth.signOut({ scope: "local" }).catch(() => {});
      router.replace("/sign-in");
    };
    const msg = "This permanently deletes your account, check-ins, chats, streak and XP, and the private space on this phone. It can’t be undone.";
    if (Platform.OS === "web") { if (window.confirm(`Delete your account?\n\n${msg}`)) run(); return; }
    Alert.alert("Delete your account?", msg, [{ text: "Cancel", style: "cancel" }, { text: "Delete everything", style: "destructive", onPress: run }]);
  };

  const signOut = () =>
    Alert.alert("Sign out?", session?.user.is_anonymous ? "You’re a guest. Signing out will lose this space." : "You can sign back in anytime.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: async () => { await supabase?.auth.signOut(); router.replace("/sign-in"); } },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-cream" edges={["top"]}>
      <ScrollView contentContainerClassName="gap-3 px-5 pb-8 pt-4" showsVerticalScrollIndicator={false}>
        <View className="items-center">
          <Sol size={96} level={3} />
          <Text accessibilityRole="header" className="mt-3 font-heading text-3xl text-ink">{name || "Friend"}</Text>
          <Text className="font-body text-sm text-muted">{session?.user.is_anonymous ? "Guest" : session?.user.email ?? ""}</Text>
        </View>

        {session?.user.is_anonymous && <Row glyph="lock" title="Save your space" sub="Add an email so you never lose your check-ins" onPress={() => router.push("/sign-in?upgrade=1")} />}
        <Row glyph="bell" title="Reminders" sub="Check-ins, affirmations, breathing" onPress={() => router.push("/reminders")} />
        <Row glyph="book" title="Resources" sub="Helplines, calming tools, find a therapist" onPress={() => router.push("/resources")} />
        <Row glyph="heart" title="Wellbeing check" sub="A 1-minute WHO-5 check Sol can learn from" onPress={() => router.push("/wellbeing")} />
        <Row glyph="lock" title="Private space" sub="Only on this phone. Encrypted." onPress={() => router.push("/private")} />

        <View className="min-h-[76px] flex-row items-center rounded-card border border-line bg-card px-4">
          <View className="flex-1 py-3 pr-3">
            <Text className="font-medium text-base text-ink">Let Sol remember me</Text>
            {memoryFailed ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Retry loading this setting" onPress={loadMemory} className="min-h-[44px] justify-center">
                <Text className="font-body text-sm text-danger">Couldn’t load this setting. Tap to retry.</Text>
              </Pressable>
            ) : (
              <Text className="font-body text-sm text-muted">{memory === null ? "Loading…" : "Sol uses your recent moods, earlier chats and wellbeing check to reply more personally. You’re in control."}</Text>
            )}
          </View>
          <Toggle label="Let Sol remember me" value={memory ?? false} onChange={toggleMemory} disabled={memory === null} />
        </View>

        <Row glyph="trash" title="Clear what Sol remembers" sub="Deletes your chats and wellbeing check" onPress={clearMemory} />

        <View className="rounded-card border border-line bg-card p-4">
          <Text className="font-medium text-base text-ink">How Sol talks</Text>
          <Text className="mb-2 font-body text-sm text-muted">Pick the tone that suits you.</Text>
          <View className="flex-row gap-3">
            <Chip label="Gentle" selected={style === "gentle"} onPress={() => pickStyle("gentle")} />
            <Chip label="Direct" selected={style === "direct"} onPress={() => pickStyle("direct")} />
          </View>
        </View>

        <View className="min-h-[68px] flex-row items-center rounded-card border border-line bg-card px-4">
          <View className="flex-1 py-3 pr-3">
            <Text className="font-medium text-base text-ink">Sounds</Text>
            <Text className="font-body text-sm text-muted">Soft chimes for check-ins and breathing. Silent when your phone is.</Text>
          </View>
          <Toggle label="Sounds" value={sound} onChange={toggleSound} />
        </View>

        {supabase && <Row glyph="logout" title="Sign out" sub="" onPress={signOut} />}
        {supabase && <Row glyph="trash" title="Delete my account" sub="Removes your account and all your data" onPress={deleteAccount} />}
        <Text className="mt-2 text-center font-body text-xs text-muted">Solace · a calm companion, not a substitute for professional care.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
