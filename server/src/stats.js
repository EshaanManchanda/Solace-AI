export const XP = { checkin: 10, breathe: 15, affirmation: 5, reflection: 10, challenge: 15 };
export const LEVEL_XP = 100;

const dayNum = (d) => Math.floor(Date.parse(`${d}T00:00:00Z`) / 86400000);

/**
 * checkins: [{local_date}], activities: [{type, xp?, local_date}], today: 'YYYY-MM-DD' (client local date).
 * Streak = consecutive local days with any activity, ending today or yesterday (so it survives until today ends).
 */
export function computeStats(checkins, activities, today) {
  const xp = checkins.length * XP.checkin + activities.reduce((s, a) => s + (a.xp ?? XP[a.type] ?? 0), 0);
  const days = new Set([...checkins, ...activities].map((r) => dayNum(r.local_date)));
  let cursor = dayNum(today);
  if (!days.has(cursor)) cursor -= 1;
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor--;
  }
  const sorted = [...days].sort((a, b) => a - b);
  let best = 0, run = 0;
  sorted.forEach((d, i) => { run = d === sorted[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
  const did = (t) => activities.some((a) => a.type === t);
  const level = Math.floor(xp / LEVEL_XP) + 1;
  const badges = [
    checkins.length >= 1 && "first_checkin",
    best >= 3 && "streak_3",
    best >= 7 && "streak_7",
    did("breathe") && "first_breath",
    did("challenge") && "first_challenge",
    level >= 5 && "level_5",
  ].filter(Boolean);
  return {
    badges,
    xp,
    level: Math.floor(xp / LEVEL_XP) + 1,
    levelProgress: (xp % LEVEL_XP) / LEVEL_XP,
    streak,
    challenges: activities.filter((a) => a.type === "challenge").length,
    challengesToday: activities.filter((a) => a.type === "challenge" && a.local_date === today).length,
    checkedInToday: checkins.some((c) => c.local_date === today),
  };
}
