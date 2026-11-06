import { createClient } from "@supabase/supabase-js";
import { config, isSupabaseConfigured } from "./config.js";

const opts = { auth: { persistSession: false, autoRefreshToken: false } };

/** Service-role client (server-only: seeding, memory summary). Null until .env is filled. */
export function adminClient() {
  const c = config();
  return isSupabaseConfigured(c) ? createClient(c.supabaseUrl, c.serviceKey, opts) : null;
}

/** Request-scoped client carrying the user's JWT, so Postgres RLS enforces row security. */
export function userClient(token) {
  const c = config();
  if (!isSupabaseConfigured(c)) return null;
  return createClient(c.supabaseUrl, c.anonKey, {
    ...opts,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}
