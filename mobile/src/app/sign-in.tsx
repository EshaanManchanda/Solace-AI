import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";
import { localDate } from "@/lib/date";
import { K_ANSWERS, useSession } from "@/lib/session";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { colors } from "@/theme/tokens";

async function saveProfile() {
  try {
    const raw = await AsyncStorage.getItem(K_ANSWERS);
    const a = raw ? JSON.parse(raw) : {};
    await api("/profile", { method: "PUT", body: { name: a.name, goals: a.goals, answers: a } });
  } catch {
    // profile sync is best-effort; the user can still enter the app
  }
}

export default function SignIn() {
  const router = useRouter();
  const { startPreview } = useSession();
  const [mode, setMode] = useState<"up" | "in">("up");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"email" | "guest" | "demo" | null>(null);
  const [error, setError] = useState("");
  const configured = isSupabaseConfigured();

  const enter = async (demo = false) => {
    await saveProfile();
    if (demo) await api("/seed-demo", { method: "POST", body: { today: localDate() } }).catch(() => {});
    router.replace("/(tabs)/home");
  };

  const run = async (kind: "email" | "guest" | "demo", fn: () => Promise<{ error: { message: string } | null; data?: { session?: unknown } | null }>) => {
    setBusy(kind);
    setError("");
    const { error: e, data } = await fn();
    if (e || (data && !data.session)) {
      setError(e ? e.message : "Check your email to confirm your account, then sign in.");
      if (!e) setMode("in");
      setBusy(null);
      return;
    }
    await enter(kind === "demo");
    setBusy(null);
  };

  const submit = () =>
    run("email", () =>
      mode === "up" ? supabase!.auth.signUp({ email: email.trim(), password }) : supabase!.auth.signInWithPassword({ email: email.trim(), password }),
    );

  const valid = /\S+@\S+\.\S+/.test(email) && password.length >= 6;

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView contentContainerClassName="px-6 pt-8 pb-6" keyboardShouldPersistTaps="handled">
          <View className="items-center"><Sol size={110} level={3} /></View>
          <Text className="mt-6 text-center font-heading text-3xl text-ink">{mode === "up" ? "Create your space" : "Welcome back"}</Text>
          <Text className="mt-2 text-center font-body text-base text-muted">Your check-ins and chats stay private to you.</Text>

          {!configured && (
            <View className="mt-6 rounded-card bg-peach-soft p-4">
              <Text className="font-bold text-sm text-ink">Setup needed</Text>
              <Text className="mt-1 font-body text-sm text-ink">Add your Supabase keys to mobile/.env to enable accounts.</Text>
            </View>
          )}

          <View className="mt-6 gap-3">
            <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" autoComplete="email" className="min-h-[56px] rounded-card border border-line bg-card px-4 font-body text-base text-ink" />
            <TextInput accessibilityLabel="Password" value={password} onChangeText={setPassword} placeholder="Password (6+ characters)" placeholderTextColor={colors.muted} secureTextEntry autoComplete="password" className="min-h-[56px] rounded-card border border-line bg-card px-4 font-body text-base text-ink" />
          </View>
          {!!error && <Text accessibilityRole="alert" className="mt-3 font-body text-sm text-danger">{error}</Text>}

          <View className="mt-5 gap-3">
            <Button label={mode === "up" ? "Create account" : "Sign in"} onPress={submit} loading={busy === "email"} disabled={!configured || !valid} />
            <Button variant="ghost" label={mode === "up" ? "I already have an account" : "I’m new here"} onPress={() => setMode(mode === "up" ? "in" : "up")} />
          </View>

          <View className="my-5 flex-row items-center gap-3">
            <View className="h-px flex-1 bg-line" /><Text className="font-body text-sm text-muted">or</Text><View className="h-px flex-1 bg-line" />
          </View>

          <View className="gap-3">
            <Button variant="soft" label="Continue as guest" loading={busy === "guest"} disabled={!configured} onPress={() => run("guest", () => supabase!.auth.signInAnonymously())} />
            <Button variant="soft" label="Try the demo (5-day streak)" loading={busy === "demo"} disabled={!configured} onPress={() => run("demo", () => supabase!.auth.signInAnonymously())} />
            {!configured && <Button variant="ghost" label="Preview the app without an account" onPress={() => { startPreview(); router.replace("/(tabs)/home"); }} />}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
