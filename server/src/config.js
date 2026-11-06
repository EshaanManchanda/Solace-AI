export const config = () => ({
  port: Number(process.env.PORT) || 4000,
  supabaseUrl: process.env.SUPABASE_URL || "",
  anonKey: process.env.SUPABASE_ANON_KEY || "",
  serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  jwtSecret: process.env.SUPABASE_JWT_SECRET || "",
  geminiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.1-flash-lite", // fast + reliable on free keys; fallbacks in model.js
});

export const isSupabaseConfigured = (c = config()) =>
  /^https?:\/\/.+/.test(c.supabaseUrl) && !!c.anonKey && !!c.serviceKey;
export const isGeminiConfigured = (c = config()) => !!c.geminiKey;
