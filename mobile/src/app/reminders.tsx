import { Icon, type IconName } from "@/components/icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, tap } from "@/components/ui";
import { applyPrefs, DEFAULT_PREFS, loadPrefs, openSettings, sendTestNudge, type Prefs } from "@/lib/notifications";
import { colors } from "@/theme/tokens";

const ROWS = [
  { key: "checkin", title: "Mood check-in", sub: "A nudge to log how you feel" },
  { key: "affirmation", title: "Daily affirmation", sub: "A kind note from Sol" },
  { key: "breathe", title: "Breathing break", sub: "Four slow cycles" },
  { key: "selfcare", title: "Self-care", sub: "Water, stretch, wind down" },
  { key: "evening", title: "Evening chat", sub: "“How was your day?” Stays on this phone" },
] as const;

const HOURS = ["07:00", "08:00", "09:00", "12:00", "15:00", "18:00", "20:00", "22:00"];
const next = (t: string) => HOURS[(Math.max(HOURS.indexOf(t), -1) + 1) % HOURS.length];

export default function Reminders() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [label, setLabel] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    loadPrefs().then(setPrefs);
  }, []);

  const update = async (p: Prefs) => {
    setPrefs(p);
    const ok = await applyPrefs(p);
    if (!ok) {
      setMsg("Notifications are off for Solace. Turn them on in Settings to get reminders.");
      Alert.alert("Notifications are off", "Allow notifications for Solace to receive gentle reminders.", [
        { text: "Not now", style: "cancel" },
        { text: "Open Settings", onPress: openSettings },
      ]);
    } else setMsg("");
  };

  const nudge = async () => {
    const ok = await sendTestNudge();
    setMsg(ok ? "Sent! Close the app now. Sol will nudge you in 5 seconds." : "Allow notifications for Solace in Settings first.");
  };

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-row items-center px-2 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => router.back()} className="h-11 w-11 items-center justify-center">
          <Icon name="back" color={colors.ink} size={22} />
        </Pressable>
        <Text accessibilityRole="header" className="font-heading text-2xl text-ink">Reminders</Text>
      </View>
      <ScrollView contentContainerClassName="gap-3 px-5 pb-8 pt-2" keyboardShouldPersistTaps="handled">
        <Text className="font-body text-base text-muted">Gentle nudges that work even when the app is closed. Tap a time to change it.</Text>

        {ROWS.map((r) => (
          <View key={r.key} className="min-h-[72px] flex-row items-center rounded-card border border-line bg-card px-4">
            <View className="flex-1 py-3">
              <Text className="font-medium text-base text-ink">{r.title}</Text>
              <Text className="font-body text-sm text-muted">{r.sub}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${r.title} time ${prefs[r.key].time}, tap to change`}
              onPress={() => { tap(); update({ ...prefs, [r.key]: { ...prefs[r.key], time: next(prefs[r.key].time) } }); }}
              className="mr-3 min-h-[44px] justify-center rounded-full bg-sage-soft px-3"
            >
              <Text className="font-bold text-sm text-sage-dark">{prefs[r.key].time}</Text>
            </Pressable>
            <Switch
              accessibilityLabel={`${r.title} reminder`}
              value={prefs[r.key].on}
              onValueChange={(on) => update({ ...prefs, [r.key]: { ...prefs[r.key], on } })}
              trackColor={{ true: colors.sage, false: colors.line }}
            />
          </View>
        ))}

        <Text className="mt-3 font-heading text-xl text-ink">Your own reminders</Text>
        {prefs.custom.map((c) => (
          <View key={c.id} className="min-h-[56px] flex-row items-center rounded-card border border-line bg-card pl-4">
            <Text className="flex-1 font-body text-base text-ink">{c.label}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${c.label} time ${c.time}, tap to change`}
              onPress={() => { tap(); update({ ...prefs, custom: prefs.custom.map((x) => (x.id === c.id ? { ...x, time: next(x.time) } : x)) }); }}
              className="mr-1 min-h-[44px] justify-center rounded-full bg-sage-soft px-3"
            >
              <Text className="font-bold text-sm text-sage-dark">{c.time}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${c.label}`} onPress={() => update({ ...prefs, custom: prefs.custom.filter((x) => x.id !== c.id) })} className="h-11 w-11 items-center justify-center">
              <Icon name="close" color={colors.muted} size={20} />
            </Pressable>
          </View>
        ))}
        <View className="flex-row gap-2">
          <TextInput
            accessibilityLabel="New reminder text"
            value={label}
            onChangeText={setLabel}
            placeholder="e.g. Call a friend"
            placeholderTextColor={colors.muted}
            maxLength={60}
            className="min-h-[48px] flex-1 rounded-card border border-line bg-card px-4 font-body text-base text-ink"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add reminder at 18:00"
            disabled={!label.trim()}
            onPress={() => { update({ ...prefs, custom: [...prefs.custom, { id: String(Date.now()), label: label.trim(), time: "18:00" }] }); setLabel(""); }}
            className={`h-12 items-center justify-center rounded-card bg-sage-dark px-4 ${label.trim() ? "" : "opacity-40"}`}
          >
            <Text className="font-bold text-white">Add</Text>
          </Pressable>
        </View>
        <Text className="font-body text-xs text-muted">New reminders start at 18:00 each day. Tap a time to change it.</Text>

        <View className="mt-4 rounded-sheet bg-peach-soft p-5">
          <Text className="font-heading text-xl text-ink">Preview notification delivery</Text>
          <Text className="mt-1 font-body text-sm text-ink">Sends a sample reminder in 5 seconds. Close the app, then tap it to jump to your check-in.</Text>
          <View className="mt-3"><Button label="Send 5-second preview notification" onPress={nudge} /></View>
        </View>
        {!!msg && <Text accessibilityLiveRegion="polite" className="text-center font-body text-sm text-muted">{msg}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
