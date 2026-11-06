// Pure helpers for the sound screen. The sleep timer stores an end timestamp, not a counter, so a phone that
// was locked or backgrounded still stops on time.
export const remainingMs = (endAt: number, now: number) => Math.max(0, endAt - now);

export function fmtRemaining(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Volume moves in tenths and stays within 0..1 (rounded so 0.1 + 0.2 style drift never shows). */
export const clampVolume = (v: number, delta: number) => Math.round(Math.min(1, Math.max(0, v + delta)) * 10) / 10;
