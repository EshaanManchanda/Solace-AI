import { supabase } from "./supabase";

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/$/, "");

/** Fire-and-forget: wakes a sleeping free-tier server while the user reads the splash/onboarding. */
export function warmUp() {
  if (API_URL) fetch(`${API_URL}/health`).catch(() => {});
}

export async function authHeaders(): Promise<Record<string, string>> {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!API_URL) throw new Error("not_configured");
  const res = await fetch(`${API_URL}${path}`, {
    method: init.method ?? "GET",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return (await res.json()) as T;
}
