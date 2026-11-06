import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { wrapLanguageModel } from "ai";

// If the primary model is overloaded (503), hanging, or retired (404), the next one answers instead, so a demo never dies on one model.
const FALLBACKS = ["gemini-flash-latest", "gemini-3.5-flash"];
const FIRST_RESPONSE_MS = 8_000;
const COOLDOWN_MS = 60_000; // a model that just failed (quota/overload/timeout) is skipped for a minute // only limits time-to-first-response, not the stream itself

async function attempt(model, params, ms) {
  const ctl = new AbortController();
  params.abortSignal?.addEventListener("abort", () => ctl.abort(params.abortSignal.reason), { once: true });
  const timer = setTimeout(() => ctl.abort(new Error(`${model.modelId} first response timed out`)), ms);
  try {
    return await model.doStream({ ...params, abortSignal: ctl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Returns a model that tries each in order when a request fails or stalls before streaming starts. */
export function withFallback(models, ms = FIRST_RESPONSE_MS, cooldown = COOLDOWN_MS) {
  const [first, ...rest] = models;
  const downUntil = new Map();
  if (!rest.length) return first;
  return wrapLanguageModel({
    model: first,
    middleware: {
      specificationVersion: "v3",
      wrapStream: async ({ params, model }) => {
        let last;
        const all = [model, ...rest];
        const healthy = all.filter((m) => (downUntil.get(m.modelId) ?? 0) < Date.now());
        for (const m of healthy.length ? healthy : all) {
          if (params.abortSignal?.aborted) break;
          try {
            return await attempt(m, params, ms);
          } catch (e) {
            last = e;
            downUntil.set(m.modelId, Date.now() + cooldown);
            console.warn("model failed:", m.modelId, "-", String(e?.message ?? e).slice(0, 80));
          }
        }
        throw last;
      },
    },
  });
}

export function buildModel(c) {
  if (!c.geminiKey) return null;
  const google = createGoogleGenerativeAI({ apiKey: c.geminiKey });
  const ids = [c.geminiModel, ...FALLBACKS].filter((id, i, a) => id && a.indexOf(id) === i);
  return withFallback(ids.map((id) => google(id)));
}
