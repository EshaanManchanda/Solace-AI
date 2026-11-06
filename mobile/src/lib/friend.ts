import { isCrisis } from "./crisis.ts";
import { MOODS } from "./moods.ts";

// "How was your day?" with Sol, scripted. Pure logic: no network, no storage. The screen saves to the vault only if the user asks.
export type Step = "mood" | "best" | "weigh" | "done";
export type Draft = { mood: number | null; best: string; weigh: string };
export const EMPTY: Draft = { mood: null, best: "", weigh: "" };

const ORDER: Step[] = ["mood", "best", "weigh", "done"];
export const nextStep = (s: Step): Step => ORDER[Math.min(ORDER.indexOf(s) + 1, ORDER.length - 1)];

const low = (m: number | null) => m !== null && m <= 2;

export function prompt(step: Exclude<Step, "done">, mood: number | null): string {
  if (step === "mood") return "Hi, it’s me. How was your day?";
  if (step === "best") return low(mood) ? "That sounds heavy. Was there any small thing that was okay, even a cup of tea?" : "Tell me about the best part of it.";
  return low(mood) ? "Is something weighing on you? You can say it here." : "Anything on your mind, big or small?";
}

const GENTLE = [
  "Thank you for telling me. That’s a lot to carry, and I’m here.",
  "I hear you. You don’t have to fix anything tonight.",
  "Thanks for trusting me with that. Be soft with yourself.",
];
const WARM = [
  "I’m glad you told me. I love hearing about your day.",
  "That sounds like a good one to hold onto.",
  "Thanks for sharing it with me. Sleep well tonight.",
];
/** i is any integer (pass a random one); it picks among fixed lines. */
export const reply = (mood: number | null, i: number): string => {
  const pool = low(mood) ? GENTLE : WARM;
  return pool[Math.abs(i) % pool.length];
};

/** The text that would be saved: what was said, nothing invented. Empty when everything was skipped. */
export function toNote(d: Draft, at: Date): string {
  const m = MOODS.find((x) => x.value === d.mood);
  const lines = [
    m && `Mood: ${m.label}`,
    d.best.trim() && `Best part: ${d.best.trim()}`,
    d.weigh.trim() && `Weighing on me: ${d.weigh.trim()}`,
  ].filter(Boolean);
  return lines.length ? [`Evening chat, ${at.toLocaleDateString()}`, ...lines].join("\n") : "";
}

export const hasCrisis = (d: Draft) => isCrisis(d.best) || isCrisis(d.weigh);
