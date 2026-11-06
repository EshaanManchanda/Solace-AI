import { streamText } from "ai";
import { z } from "zod";
import { isCrisis } from "./safety.js";

export const MIN_CHECKINS = 7; // below this there is no pattern worth sending to a model; presets are enough
const BUCKETS = ["low", "mid", "high"];
export const EMOTIONS = ["calm", "grateful", "hopeful", "tired", "stressed", "anxious", "sad", "lonely", "irritable", "overwhelmed"]; // same list as the check-in screen
const MAX_RETURNED = 12;
const bucketOf = (mood) => (mood <= 2 ? "low" : mood === 3 ? "mid" : "high");
const inflight = new Map(); // userId -> generation promise, so two quick opens don't call Gemini twice

const SYSTEM =
  "You write short encouragement lines that Sol, a calm wellness companion, shows a user on their home screen. " +
  'Return ONLY JSON: {"low":[4 items],"mid":[4 items],"high":[4 items]} where each item is {"text": string, "tags": string[]}. ' +
  `tags are 0-3 of: ${EMOTIONS.join(", ")} (feelings the line suits; empty = any). ` +
  "low = for days the user feels rough or low: validate the feeling, then offer one tiny kind step (a slow breath, water, talking to Sol). " +
  "mid = steady days: gentle, grounding. high = good days: warm celebration. " +
  "Each text is under 120 characters, second person, no emojis, no medical advice or diagnosis, no promises, never claim to be human or a therapist. " +
  "Use the user's name at most once per bucket. Reflect patterns in general terms; never quote their notes.";

export function buildCheersPrompt({ name, checkins }) {
  const lines = checkins.map((c) => `${c.local_date}: mood ${c.mood}/5; ${(c.emotions ?? []).join(", ") || "no emotions"}${c.note ? `; note: ${c.note.slice(0, 160)}` : ""}`);
  return `Name: ${name || "friend"}\nRecent check-ins (newest first):\n${lines.join("\n")}`;
}

/** Strict: three buckets, 3-6 lines each, each 1-140 chars; unknown tags are dropped. Anything else is rejected. */
export function parseCheers(text) {
  const raw = String(text ?? "").replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  const out = {};
  for (const b of BUCKETS) {
    const list = Array.isArray(data?.[b]) ? data[b] : [];
    const items = list.map((i) => ({
      text: typeof i?.text === "string" ? i.text.trim() : "",
      tags: (Array.isArray(i?.tags) ? i.tags : []).filter((t) => EMOTIONS.includes(t)).slice(0, 3),
    }));
    if (items.length < 3 || items.length > 6 || items.some((i) => !i.text || i.text.length > 140)) return null;
    out[b] = items;
  }
  return out;
}

const query = z.object({ mood: z.coerce.number().int().min(1).max(5), emotions: z.string().max(200).optional() });

/** Tag matches first, then untagged (fits any feeling), then the rest; within a group the user's own AI-written lines come before shared presets. */
function rank(rows, emotions) {
  const score = (r) => (r.tags.some((t) => emotions.includes(t)) ? 0 : r.tags.length === 0 ? 2 : 4) + (r.source === "ai" ? 0 : 1);
  return [...rows].sort((a, b) => score(a) - score(b));
}

/** store: { context(req, limit) -> {profile, checkins}, cheers(req, bucket) -> rows, addCheers(req, rows) } */
export function cheersHandler({ getModel, store }) {
  const generate = async (req, rows) => {
    const model = getModel();
    if (!model) return false;
    const today = new Date().toISOString().slice(0, 10);
    if (rows.some((r) => r.source === "ai" && r.created_at.slice(0, 10) === today)) return false; // already written today
    const { profile, checkins = [] } = await store.context(req, 30).catch(() => ({}));
    const ok = profile?.memory_consent !== false && checkins.length >= MIN_CHECKINS && !checkins.some((c) => isCrisis(c.note ?? ""));
    if (!ok) return false;
    const result = streamText({ model, system: SYSTEM, prompt: buildCheersPrompt({ name: profile?.name, checkins }), abortSignal: AbortSignal.timeout(15_000) });
    const parsed = parseCheers(await result.text);
    if (!parsed) return false;
    // ponytail: ~12 rows per user per day, never pruned; delete own ai rows older than ~2 weeks if the table grows
    await store.addCheers(req, BUCKETS.flatMap((b) => parsed[b].map((i) => ({ bucket: b, tags: i.tags, body: i.text, source: "ai" }))));
    return true;
  };

  return async (req, res) => {
    const q = query.safeParse(req.query);
    if (!q.success) return res.status(400).json({ error: "invalid_request" });
    const bucket = bucketOf(q.data.mood);
    const emotions = (q.data.emotions ?? "").split(",").map((s) => s.trim()).filter((s) => EMOTIONS.includes(s));
    try {
      let rows = await store.cheers(req, bucket);
      if (!inflight.has(req.user.id)) {
        const p = generate(req, rows).catch((e) => (console.warn("cheers failed:", String(e?.message ?? e).slice(0, 80)), false)).finally(() => inflight.delete(req.user.id));
        inflight.set(req.user.id, p);
      }
      if (await inflight.get(req.user.id)) rows = await store.cheers(req, bucket);
      const messages = rank(rows, emotions).slice(0, MAX_RETURNED).map((r) => ({ id: r.id, text: r.body, source: r.source }));
      res.json({ messages, ai: messages.some((m) => m.source === "ai") });
    } catch (e) {
      console.error(e.message);
      res.status(500).json({ error: "server_error" });
    }
  };
}
