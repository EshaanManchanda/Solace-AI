import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "./supabase";

const K_ONBOARDED = "solace.onboarded";
export const K_ANSWERS = "solace.answers";
export const K_MOOD = "solace.lastMood"; // latest mood within 2 days, written by Home, read by Calm

type Ctx = {
  ready: boolean;
  session: Session | null;
  onboarded: boolean;
  finishOnboarding: (answers: Record<string, unknown>) => Promise<void>;
  /** Dev-only escape hatch when Supabase isn't configured yet. */
  preview: boolean;
  startPreview: () => void;
};

const SessionCtx = createContext<Ctx>(null as unknown as Ctx);
export const useSession = () => useContext(SessionCtx);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [onboarded, setOnboarded] = useState(false);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [flag, s] = await Promise.all([
        AsyncStorage.getItem(K_ONBOARDED).catch(() => null),
        supabase?.auth.getSession().then((r) => r.data.session).catch(() => null) ?? null,
      ]);
      if (!alive) return;
      setOnboarded(flag === "1");
      setSession(s);
      setReady(true);
    })();
    const sub = supabase?.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => {
      alive = false;
      sub?.data.subscription.unsubscribe();
    };
  }, []);

  const finishOnboarding = useCallback(async (answers: Record<string, unknown>) => {
    await AsyncStorage.multiSet([[K_ONBOARDED, "1"], [K_ANSWERS, JSON.stringify(answers)]]).catch(() => {});
    setOnboarded(true);
  }, []);

  const value = useMemo(
    () => ({ ready, session, onboarded, finishOnboarding, preview, startPreview: () => setPreview(true) }),
    [ready, session, onboarded, finishOnboarding, preview],
  );
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}
