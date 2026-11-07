import cors from "cors";
import express from "express";
import { z } from "zod";
import { requireAuth } from "./auth.js";
import { chatHandler } from "./chat.js";
import { cheersHandler } from "./cheers.js";
import { buildModel } from "./model.js";
import { config, isGeminiConfigured, isSupabaseConfigured } from "./config.js";
import { buildDemoSeed } from "./seed.js";
import { computeStats, XP } from "./stats.js";
import { privacyHtml, termsHtml } from "./legal.js";
import { supabaseStore } from "./store.js";
import { adminClient, userClient } from "./supabase.js";

const realDate = (s) => new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s; // rejects 2026-02-31 (and throws on garbage, caught below)
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((s) => { try { return realDate(s); } catch { return false; } });
// Device-local date can differ from the server's UTC day by at most a day; 3 days of slack still stops XP/streak farming with fake dates.
const recentDate = date.refine((s) => Math.abs(Date.parse(`${s}T00:00:00Z`) - Date.now()) < 3 * 86400000);
const schemas = {
  profile: z.object({
    name: z.string().max(60).optional(),
    goals: z.array(z.string().max(40)).max(10).optional(),
    answers: z.record(z.any()).refine((a) => JSON.stringify(a).length <= 5000).optional(),
    memory_consent: z.boolean().optional(),
    style: z.enum(["gentle", "direct"]).optional(),
    wellbeing: z.object({ score: z.number().int().min(0).max(100), date }).optional(),
  }),
  checkin: z.object({
    mood: z.number().int().min(1).max(5),
    emotions: z.array(z.string().max(30)).max(8).default([]),
    note: z.string().max(1000).optional(),
    local_date: recentDate,
  }),
  activity: z.object({ type: z.enum(["breathe", "affirmation", "reflection", "challenge"]), local_date: recentDate }),
};

const bad = (res, e) => res.status(400).json({ error: "invalid_request", details: e.issues?.map((i) => i.path.join(".")) });
const fail = (res, error) => (error ? (console.error(error.message), res.status(500).json({ error: "server_error" })) : null);

const defaultModel = () => buildModel(config());

export function createApp({ verify, getModel = defaultModel, store = supabaseStore, userDb = userClient, adminDb = adminClient } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors());
  app.use((_req, res, next) => (res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" }), next()));
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) =>
    res.json({ ok: true, configured: { supabase: isSupabaseConfigured(), gemini: isGeminiConfigured() } }),
  );

  app.get("/privacy", (_req, res) => res.type("html").send(privacyHtml(process.env.CONTACT_EMAIL)));
  app.get("/terms", (_req, res) => res.type("html").send(termsHtml(process.env.CONTACT_EMAIL)));

  const auth = requireAuth(verify);
  app.get("/me", auth, (req, res) => res.json({ id: req.user.id, isAnonymous: req.user.isAnonymous }));

  // Request-scoped client: Postgres RLS enforces that users only touch their own rows.
  const db = (req) => userDb(req.token);

  app.put("/profile", auth, async (req, res) => {
    const p = schemas.profile.safeParse(req.body);
    if (!p.success) return bad(res, p.error);
    const { error } = await db(req).from("profiles").upsert({ user_id: req.user.id, ...p.data }, { onConflict: "user_id" });
    fail(res, error) ?? res.json({ ok: true });
  });

  app.param("id", (req, res, next, v) => (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? next() : res.status(400).json({ error: "invalid_request" })));

  app.get("/profile", auth, async (req, res) => {
    const { data, error } = await db(req).from("profiles").select("*").eq("user_id", req.user.id).maybeSingle();
    fail(res, error) ?? res.json(data ?? {});
  });

  app.post("/checkins", auth, async (req, res) => {
    const p = schemas.checkin.safeParse(req.body);
    if (!p.success) return bad(res, p.error);
    const { data, error } = await db(req)
      .from("mood_checkins")
      .upsert({ user_id: req.user.id, ...p.data }, { onConflict: "user_id,local_date" })
      .select()
      .single();
    fail(res, error) ?? res.json(data);
  });

  app.get("/checkins", auth, async (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 60);
    const { data, error } = await db(req)
      .from("mood_checkins")
      .select("mood,emotions,note,local_date")
      .order("local_date", { ascending: false })
      .limit(days);
    fail(res, error) ?? res.json(data);
  });

  app.post("/activities", auth, async (req, res) => {
    const p = schemas.activity.safeParse(req.body);
    if (!p.success) return bad(res, p.error);
    const { data, error } = await db(req)
      .from("activities")
      .insert({ user_id: req.user.id, ...p.data, xp: XP[p.data.type] })
      .select()
      .single();
    fail(res, error) ?? res.json(data);
  });

  app.get("/stats", auth, async (req, res) => {
    const today = date.safeParse(req.query.today);
    if (!today.success) return bad(res, today.error);
    const [c, a] = await Promise.all([
      db(req).from("mood_checkins").select("local_date"),
      db(req).from("activities").select("type,xp,local_date"),
    ]);
    fail(res, c.error || a.error) ?? res.json(computeStats(c.data, a.data, today.data));
  });

  app.get("/reminders", auth, async (req, res) => {
    const { data, error } = await db(req).from("reminder_prefs").select("prefs").eq("user_id", req.user.id).maybeSingle();
    fail(res, error) ?? res.json(data?.prefs ?? {});
  });

  app.put("/reminders", auth, async (req, res) => {
    const p = z.record(z.any()).safeParse(req.body);
    if (!p.success || JSON.stringify(p.data).length > 5000) return res.status(400).json({ error: "invalid_request" });
    const { error } = await db(req)
      .from("reminder_prefs")
      .upsert({ user_id: req.user.id, prefs: p.data, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    fail(res, error) ?? res.json({ ok: true });
  });

  app.post("/chat", auth, chatHandler({ getModel, store }));
  app.get("/cheers", auth, cheersHandler({ getModel, store }));

  app.post("/conversations", auth, async (req, res) => {
    const { data, error } = await db(req).from("conversations").insert({ user_id: req.user.id }).select("id,title,updated_at").single();
    fail(res, error) ?? res.json(data);
  });

  app.get("/conversations", auth, async (req, res) => {
    const { data, error } = await db(req).from("conversations").select("id,title,updated_at").order("updated_at", { ascending: false }).limit(50);
    fail(res, error) ?? res.json(data);
  });

  app.get("/conversations/:id/messages", auth, async (req, res) => {
    const { data, error } = await db(req)
      .from("messages")
      .select("id,role,parts")
      .eq("conversation_id", req.params.id)
      .order("created_at", { ascending: true });
    fail(res, error) ?? res.json(data);
  });

  app.delete("/conversations/:id", auth, async (req, res) => {
    const { error } = await db(req).from("conversations").delete().eq("id", req.params.id);
    fail(res, error) ?? res.json({ ok: true });
  });

  // "Clear what Sol remembers": chats (messages cascade), wellbeing score, memory summary. Check-ins and XP stay.
  app.delete("/memory", auth, async (req, res) => {
    const sb = db(req);
    const [c, p] = await Promise.all([
      sb.from("conversations").delete().eq("user_id", req.user.id),
      sb.from("profiles").update({ wellbeing: null, memory_summary: null }).eq("user_id", req.user.id),
    ]);
    fail(res, c.error || p.error) ?? res.json({ ok: true });
  });

  // Store rule (Apple + Google): users must be able to delete their account and data in-app. Every table cascades from auth.users.
  app.delete("/account", auth, async (req, res) => {
    const admin = adminDb();
    if (!admin) return res.status(503).json({ error: "not_configured" });
    const { error } = await admin.auth.admin.deleteUser(req.user.id);
    fail(res, error) ?? res.json({ ok: true });
  });

  // Judge-friendly sandbox: only seeds a user that has no history yet.
  app.post("/seed-demo", auth, async (req, res) => {
    if (!req.user.isAnonymous) return res.status(403).json({ error: "demo_only_for_guests" });
    const today = date.safeParse(req.body?.today ?? req.query.today);
    if (!today.success) return bad(res, today.error);
    const sb = db(req);
    const existing = await sb.from("mood_checkins").select("id", { head: true, count: "exact" });
    if (existing.error) return fail(res, existing.error);
    if ((existing.count ?? 0) > 0) return res.json({ ok: true, seeded: false });

    // Guests start empty, so on failure wipe whatever landed (a retry would otherwise see check-ins and skip seeding).
    // A unique violation means a parallel call is seeding: leave its rows alone.
    const seedFail = async (e) => {
      if (e.code === "23505") return res.json({ ok: true, seeded: false });
      await Promise.all(["mood_checkins", "activities", "conversations"].map((t) => sb.from(t).delete().eq("user_id", req.user.id))).catch(() => {});
      return fail(res, e);
    };
    const seed = buildDemoSeed(req.user.id, today.data);
    const steps = [
      // sign-in saves the profile first, so merge only is_demo (ignoreDuplicates would leave it false)
      sb.from("profiles").upsert({ user_id: req.user.id, is_demo: true }, { onConflict: "user_id" }),
      sb.from("mood_checkins").insert(seed.checkins),
      sb.from("activities").insert(seed.activities),
    ];
    for (const r of await Promise.all(steps)) if (r.error) return seedFail(r.error);

    for (const [i, c] of seed.conversations.entries()) {
      const stamp = new Date(Date.now() - (i + 1) * 86400000).toISOString();
      const conv = await sb.from("conversations").insert({ user_id: req.user.id, title: c.title, updated_at: stamp }).select("id").single();
      if (conv.error) return seedFail(conv.error);
      const rows = c.messages.map(([role, text], k) => ({
        conversation_id: conv.data.id,
        user_id: req.user.id,
        role,
        parts: [{ type: "text", text }],
        created_at: new Date(Date.parse(stamp) + k * 1000).toISOString(),
      }));
      const m = await sb.from("messages").insert(rows);
      if (m.error) return seedFail(m.error);
    }
    res.json({ ok: true, seeded: true });
  });

  return app;
}
