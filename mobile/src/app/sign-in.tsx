import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from "react-native";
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

function friendly(m: string) {
  if (/invalid login/i.test(m)) return "That email and password don’t match. Try again, or create an account.";
  if (/already registered/i.test(m)) return "That email already has an account. Try signing in instead.";
  if (/anonymous/i.test(m)) return "Guest mode isn’t available right now. Please create an account instead.";
  if (/network|fetch/i.test(m)) return "Can’t reach Sol right now. Check your connection and try again.";
  return m;
}

export default function SignIn() {
  const router = useRouter();
  const { startPreview } = useSession();
  const upgrade = useLocalSearchParams<{ upgrade?: string }>().upgrade === "1"; // a guest saving their space
  const [mode, setMode] = useState<"up" | "in">("up");
  const [info, setInfo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"email" | "guest" | "demo" | null>(null);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const pwRef = useRef<TextInput>(null);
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
      setError(e ? friendly(e.message) : "Check your email to confirm your account, then sign in.");
      if (!e) setMode("in");
      setBusy(null);
      return;
    }
    await enter(kind === "demo");
    setBusy(null);
  };

  const submit = () =>
    upgrade ? saveGuest() : run("email", () =>
      mode === "up" ? supabase!.auth.signUp({ email: email.trim(), password }) : supabase!.auth.signInWithPassword({ email: email.trim(), password }),
    );

  const saveGuest = async () => {
    setBusy("email");
    setError("");
    const { data, error: e } = await supabase!.auth.updateUser({ email: email.trim(), password });
    setBusy(null);
    if (e) return setError(friendly(e.message));
    if (data.user?.is_anonymous || !data.user?.email) return setInfo("Check your inbox to confirm your email. Your space is kept safe meanwhile.");
    await saveProfile();
    router.replace("/(tabs)/me");
  };

  const forgot = async () => {
    if (!/\S+@\S+\.\S+/.test(email)) return setError("Enter your email above first, then tap “Forgot password?”.");
    setError("");
    const { error: e } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: Linking.createURL("reset") });
    if (e) setError(friendly(e.message));
    else setInfo("If that email has an account, a reset link is on its way.");
  };

  const valid = /\S+@\S+\.\S+/.test(email) && password.length >= 6;

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView contentContainerClassName="px-6 pt-8 pb-6" keyboardShouldPersistTaps="handled">
          <View className="items-center"><Sol size={110} level={3} /></View>
          <Text className="mt-6 text-center font-heading text-3xl text-ink">{upgrade ? "Save your space" : mode === "up" ? "Create your space" : "Welcome back"}</Text>
          <Text className="mt-2 text-center font-body text-sm text-muted">Your check-ins and chats are stored in your account, and Google Gemini AI processes your messages to write Sol’s replies. Sol is an AI companion, not a therapist.</Text>

          {!configured && <Text accessibilityRole="alert" className="mt-4 text-center font-body text-sm text-ink">Sol is temporarily offline. Please try again in a moment.</Text>}

          <View className="mt-6 gap-3">
            <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => pwRef.current?.focus()} className="min-h-[56px] rounded-card border border-line bg-card px-4 font-body text-base text-ink" />
            <View className="min-h-[56px] flex-row items-center rounded-card border border-line bg-card pr-1">
              <TextInput ref={pwRef} accessibilityLabel="Password" value={password} onChangeText={setPassword} accessibilityHint="At least 6 characters" placeholder="Password" placeholderTextColor={colors.muted} secureTextEntry={!show} autoCapitalize="none" autoComplete={mode === "up" ? "new-password" : "current-password"} textContentType={mode === "up" ? "newPassword" : "password"} returnKeyType="go" onSubmitEditing={() => valid && configured && submit()} className="min-h-[56px] flex-1 px-4 font-body text-base text-ink" />
              <Pressable accessibilityRole="button" accessibilityLabel={show ? "Hide password" : "Show password"} onPress={() => setShow(!show)} className="min-h-[44px] justify-center px-3"><Text className="font-body text-sm text-muted">{show ? "Hide" : "Show"}</Text></Pressable>
            </View>
          </View>
          {!valid && !!(email || password) && !error && <Text className="mt-3 font-body text-sm text-muted">Enter a valid email and a password of 6+ characters.</Text>}
          {!!info && <Text accessibilityRole="alert" className="mt-3 font-body text-sm text-sage-dark">{info}</Text>}
          {!!error && <Text accessibilityRole="alert" className="mt-3 font-body text-sm text-danger">{error}</Text>}

          <View className="mt-5 gap-3">
            <Button label={upgrade ? "Save my space" : mode === "up" ? "Create account" : "Sign in"} onPress={submit} loading={busy === "email"} disabled={!configured || !valid} />
            {!upgrade && <Button variant="ghost" label={mode === "up" ? "I already have an account" : "I’m new here"} onPress={() => setMode(mode === "up" ? "in" : "up")} />}
            {mode === "in" && !upgrade && <Button variant="ghost" label="Forgot password?" onPress={forgot} disabled={!configured} />}
            {upgrade && <Button variant="ghost" label="Not now" onPress={() => router.back()} />}
          </View>
          {!upgrade && (
            <>
          <View className="my-5 flex-row items-center gap-3">
            <View className="h-px flex-1 bg-line" /><Text className="font-body text-sm text-muted">or look around first</Text><View className="h-px flex-1 bg-line" />
          </View>

          <View className="gap-3">
            <Button label="Try a sample journey (5-day streak)" loading={busy === "demo"} disabled={!configured} onPress={() => run("demo", () => supabase!.auth.signInAnonymously())} />
            <Button variant="soft" label="Start fresh as a guest" loading={busy === "guest"} disabled={!configured} onPress={() => run("guest", () => supabase!.auth.signInAnonymously())} />
            {!configured && <Button variant="ghost" label="Preview the app without an account" onPress={() => { startPreview(); router.replace("/(tabs)/home"); }} />}
          </View>

            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
