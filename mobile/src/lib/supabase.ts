import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** createClient throws on empty/invalid input, so guard it: the app must still boot before .env is filled. */
export const isSupabaseConfigured = () => /^https?:\/\/.+/.test(SUPABASE_URL) && ANON.length > 10 && !SUPABASE_URL.includes("REPLACE-ME");

export const supabase = isSupabaseConfigured()
  ? createClient(SUPABASE_URL, ANON, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })
  : null;
