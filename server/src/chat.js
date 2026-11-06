import { convertToModelMessages, createUIMessageStream, pipeUIMessageStreamToResponse, stepCountIs, streamText, tool } from "ai";
import { z } from "zod";
import { CRISIS_REPLY, isCrisis } from "./safety.js";

const MOOD_WORD = { 1: "rough", 2: "low", 3: "okay", 4: "good", 5: "great" };

export function buildSystemPrompt({ profile, checkins = [], memory = true } = {}) {
  const name = profile?.name ? `The person's name is ${profile.name}.` : "";
  const goals = profile?.goals?.length ? `They came to Solace for: ${profile.goals.join(", ")}.` : "";
  const recent =
    memory && checkins.length
      ? "Recent check-ins (newest first, use only if relevant, never recite them as a list):\n" +
        checkins.map((c) => `- ${c.local_date}: ${MOOD_WORD[c.mood]}${c.emotions?.length ? ` (${c.emotions.join(", ")})` : ""}${c.note ? `, "${c.note}"` : ""}`).join("\n")
      : "";
  return [
    "You are Sol, the gentle companion inside the Solace wellness app. You are warm, calm and curious.",
    "Style: 2-4 short sentences. Reflect what the person said in your own words, then ask at most one soft question. No lectures, no bullet lists, no generic motivational slogans, no emojis unless they use them.",
    "You are not a therapist and never diagnose. For nuanced distress or hopelessness, call showCrisisResources.",
    "When it genuinely helps, offer one small activity with a tool: suggestBreathing (anxious, tense, overwhelmed), suggestAffirmation (low self-worth), suggestReflection (stuck or processing). Offer at most one per reply and still write a short caring message.",
    name,
    goals,
    recent,
  ]
    .filter(Boolean)
    .join("\n");
}

export const tools = {
  suggestBreathing: tool({
    description: "Offer a guided breathing exercise.",
    inputSchema: z.object({ reason: z.string().max(120).describe("Why breathing may help right now") }),
    execute: async ({ reason }) => ({ reason, cycles: 4 }),
  }),
  suggestAffirmation: tool({
    description: "Offer a short personal affirmation the user can save.",
    inputSchema: z.object({ affirmation: z.string().max(140).describe("One kind, specific sentence in first person") }),
    execute: async ({ affirmation }) => ({ affirmation }),
  }),
  suggestReflection: tool({
    description: "Offer a gentle journaling/reflection prompt.",
    inputSchema: z.object({ prompt: z.string().max(160) }),
    execute: async ({ prompt }) => ({ prompt }),
  }),
  showCrisisResources: tool({
    description: "Show crisis support resources when the person may be at risk of harming themselves.",
    inputSchema: z.object({}),
    execute: async () => ({ helpline: "Tele-MANAS", phone: "14416", emergency: "112" }),
  }),
};

const textOf = (m) => (m?.parts ?? []).filter((p) => p.type === "text").map((p) => p.text).join(" ");

/** Valid UI message stream (not JSON) so useChat + tool cards render the crisis reply natively. */
function crisisStream(originalMessages, onFinish) {
  return createUIMessageStream({
    originalMessages,
    onFinish,
    execute: ({ writer }) => {
      writer.write({ type: "text-start", id: "crisis-text" });
      writer.write({ type: "text-delta", id: "crisis-text", delta: CRISIS_REPLY });
      writer.write({ type: "text-end", id: "crisis-text" });
      writer.write({ type: "tool-input-available", toolCallId: "crisis-tool", toolName: "showCrisisResources", input: {} });
      writer.write({ type: "tool-output-available", toolCallId: "crisis-tool", output: { helpline: "Tele-MANAS", phone: "14416", emergency: "112" } });
    },
  });
}

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20; // protects the free Gemini quota from loops/abuse; plenty for a human
const hits = new Map();
export function tooMany(userId, now = Date.now()) {
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(userId, recent);
  return recent.length > MAX_PER_WINDOW;
}

/** store: { context(req) -> {profile, checkins}, save(req, conversationId, messages) } */
export function chatHandler({ getModel, store }) {
  return async (req, res) => {
    const schema = z.object({ id: z.string().min(1), messages: z.array(z.any()).min(1).max(100) });
    const body = schema.safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "invalid_request" });
    const { id, messages } = body.data;
    if (tooMany(req.user.id)) return res.status(429).json({ error: "slow_down" });
    const onFinish = ({ messages: all }) => store.save(req, id, all).catch((e) => console.error("save failed:", e.message));
    res.setHeader("X-Accel-Buffering", "no");
    res.setHeader("Cache-Control", "no-cache, no-transform");

    if (isCrisis(textOf(messages.at(-1)))) {
      return pipeUIMessageStreamToResponse({ response: res, stream: crisisStream(messages, onFinish) });
    }

    const model = getModel();
    if (!model) return res.status(503).json({ error: "not_configured" });

    const ctx = await store.context(req).catch(() => ({}));
    const result = streamText({
      model,
      system: buildSystemPrompt({ ...ctx, memory: ctx.profile?.memory_consent !== false }),
      messages: await convertToModelMessages(messages),
      tools,
      stopWhen: stepCountIs(3),
      maxRetries: 1,
    });
    result.pipeUIMessageStreamToResponse(res, {
      originalMessages: messages,
      onFinish,
      onError: (e) => (console.error("chat model error:", e?.name, e?.statusCode, String(e?.message ?? e).slice(0, 400), String(e?.responseBody ?? e?.cause ?? "").slice(0, 400)), e?.statusCode === 429 ? "Sol is resting for a moment. Please try again shortly." : "Sol had trouble answering. Please try again."),
    });
  };
}
