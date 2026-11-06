import { api } from "./api";

export type Cheer = { text: string; source: "preset" | "ai" };

export const isLow = (mood: number) => mood <= 2;

/** Lines for this mood and emotions, best match first. The server holds the presets and any Gemini-written lines. */
export async function loadCheers(mood: number, emotions: string[]): Promise<Cheer[]> {
  try {
    const r = await api<{ messages: { text: string; source: Cheer["source"] }[] }>(`/cheers?mood=${mood}&emotions=${encodeURIComponent(emotions.join(","))}`);
    return r.messages;
  } catch {
    return []; // offline: Home falls back to its normal suggestion text
  }
}

/** A random line, avoiding the one just shown. */
export function pick(list: Cheer[], avoid?: string): Cheer | null {
  const pool = list.length > 1 ? list.filter((m) => m.text !== avoid) : list;
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}
