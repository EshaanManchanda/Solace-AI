import cors from "cors";
import express from "express";
import { requireAuth } from "./auth.js";
import { isGeminiConfigured, isSupabaseConfigured } from "./config.js";

export function createApp({ verify } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) =>
    res.json({ ok: true, configured: { supabase: isSupabaseConfigured(), gemini: isGeminiConfigured() } }),
  );

  const auth = requireAuth(verify);
  app.get("/me", auth, (req, res) => res.json({ id: req.user.id, isAnonymous: req.user.isAnonymous }));

  return app;
}
