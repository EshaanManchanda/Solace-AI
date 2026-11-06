/** Elapsed ms from a start timestamp plus time banked before the last pause, so backgrounding never drifts. */
export const elapsed = (startedAt: number | null, banked: number, now: number) => banked + (startedAt === null ? 0 : Math.max(0, now - startedAt));

/** 1:05.3 under an hour, 1:02:05.3 after. Tenths are floored so the display never runs ahead. */
export function fmt(ms: number): string {
  const t = Math.floor(ms / 100);
  const tenth = t % 10;
  const s = Math.floor(t / 10) % 60;
  const m = Math.floor(t / 600) % 60;
  const h = Math.floor(t / 36000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${h ? `${h}:${p(m)}` : m}:${p(s)}.${tenth}`;
}
