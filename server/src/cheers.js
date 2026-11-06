import { streamText } from "ai";
import { isCrisis } from "./safety.js";

export const MIN_CHECKINS = 7; // below this, preset messages are fine and there is no pattern worth sending to a model
const BUCKETS = ["low", "mid", "high"];
const cache = new Map(); // `${user}:${yyyy-mm-dd}` -> messages; one Gemini call per user per day

const SYSTEM =
  "You write short encouragement lines that Sol, a calm wellness companion, shows a user on their home screen. " +
  "Return ONLY JSON: {\"low\":[4 strings],\"mid\":[4 strings],\"high\":[4 strings]}. " +
  "low = for days the user feels rough or low: validate the feeling, then offer one tiny kind step (a slow breath, water, talking to Sol). " +
  "mid = steady days: gentle, grounding. high = good days: warm celebration. " +
  "Each line is under 120 characters, second person, no emojis, no medical advice or diagnosis, no promises, never claim to be human or a therapist. " +
  "Use the user's name at most once per bucket. Reflect patterns in general terms; never quote their notes.";

export function buildCheersPrompt({ name, checkins }) {
  const lines = checkins.map((c) => `${c.local_date}: mood ${c.mood}/5; ${(c.emotions ?? []).join(", ") || "no emotions"}${c.note ? `; note: ${c.note.slice(0, 160)}` : ""}`);
  return `Name: ${name || "friend"}\nRecent check-ins (newest first):\n${lines.join("\n")}`;
}

/** Strict: three buckets, 3-6 lines each, each 1-140 chars. Anything else is rejected so the app uses presets. */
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
    const list = Array.isArray(data?.[b]) ? data[b].map((s) => (typeof s === "string" ? s.trim() : "")) : [];
    if (list.length < 3 || list.length > 6 || list.some((s) => !s || s.length > 140)) return null;
    out[b] = list;
  }
  return out;
}

export function cheersHandler({ getModel, store }) {
  return async (req, res) => {
    const preset = () => res.json({ source: "preset" });
    const key = `${req.user.id}:${new Date().toISOString().slice(0, 10)}`;
    if (cache.has(key)) return res.json({ source: "ai", messages: cache.get(key) });

    const model = getModel();
    if (!model) return preset();
    const { profile, checkins = [] } = await store.context(req, 30).catch(() => ({}));
    const ok = profile?.memory_consent !== false && checkins.length >= MIN_CHECKINS && !checkins.some((c) => isCrisis(c.note ?? ""));
    if (!ok) return preset();

    try {
      const result = streamText({ model, system: SYSTEM, prompt: buildCheersPrompt({ name: profile?.name, checkins }), abortSignal: AbortSignal.timeout(15_000) });
      const messages = parseCheers(await result.text);
      if (!messages) return preset();
      if (cache.size > 500) cache.clear();
      cache.set(key, messages);
      res.json({ source: "ai", messages });
    } catch (e) {
      console.warn("cheers failed:", String(e?.message ?? e).slice(0, 80));
      preset();
    }
  };
}
