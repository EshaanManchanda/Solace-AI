import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import { Button } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { colors } from "@/theme/tokens";

/** Landing page for the password-reset email link: solace://reset#access_token=…&refresh_token=… */
export default function Reset() {
  const router = useRouter();
  const url = Linking.useURL();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const p = new URLSearchParams((url ?? "").split("#")[1] ?? "");
    const access_token = p.get("access_token");
    const refresh_token = p.get("refresh_token");
    if (!supabase || !access_token || !refresh_token) return;
    supabase.auth.setSession({ access_token, refresh_token }).then(({ error: e }) => (e ? setError("This link has expired. Ask for a new one from the sign-in screen.") : setReady(true)));
  }, [url]);

  const save = async () => {
    setBusy(true);
    const { error: e } = await supabase!.auth.updateUser({ password });
    setBusy(false);
    if (e) return setError(e.message);
    router.replace("/(tabs)/home");
  };

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 px-6 pt-8">
        <View className="items-center"><Sol size={96} level={3} /></View>
        <Text accessibilityRole="header" className="mt-6 text-center font-heading text-3xl text-ink">Choose a new password</Text>
        {ready ? (
          <>
            <TextInput accessibilityLabel="New password" value={password} onChangeText={setPassword} placeholder="New password (6+ characters)" placeholderTextColor={colors.muted} secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={() => password.length >= 6 && save()} className="mt-6 min-h-[56px] rounded-card border border-line bg-card px-4 font-body text-base text-ink" />
            {!!error && <Text accessibilityRole="alert" className="mt-3 font-body text-sm text-danger">{error}</Text>}
            <View className="mt-5"><Button label="Save password" loading={busy} disabled={password.length < 6} onPress={save} /></View>
          </>
        ) : (
          <>
            <Text accessibilityRole={error ? "alert" : undefined} className="mt-4 text-center font-body text-sm text-muted">{error || "Checking your link…"}</Text>
            {!!error && <View className="mt-5"><Button variant="soft" label="Back to sign in" onPress={() => router.replace("/sign-in")} /></View>}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
