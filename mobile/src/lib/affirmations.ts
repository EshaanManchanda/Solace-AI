// Affirmations matched to how the person feels. Lines ship in the app: nothing here touches the network.
const LOW = [
  "It’s okay to have a hard day. You don’t have to fix it today.",
  "My feelings are valid, and they will pass.",
  "I am allowed to rest.",
  "I can take this one breath at a time.",
  "Being gentle with myself is enough right now.",
];
const MID = [
  "Small steps still move me forward.",
  "I am doing the best I can today.",
  "Showing up is enough for today.",
  "I deserve the same kindness I give others.",
  "I can notice how I feel without judging it.",
];
const HIGH = [
  "I can let this good moment sink in.",
  "I’m proud of how I showed up today.",
  "I can carry this energy into something kind.",
  "I’m allowed to enjoy feeling good.",
  "I can celebrate small wins.",
];

export const forMood = (mood: number | null): string[] => (mood === null ? MID : mood <= 2 ? LOW : mood === 3 ? MID : HIGH);

/** Same line all day for a given local date (YYYY-MM-DD), a new one tomorrow. */
export const ofDay = (list: string[], date: string) => list[Math.floor(Date.parse(`${date}T12:00:00Z`) / 86400000) % list.length];

/** A different line from the current one. rand is Math.random in the app. */
export function another(list: string[], current: string, rand: () => number): string {
  const pool = list.filter((t) => t !== current);
  return (pool.length ? pool : list)[Math.floor(rand() * (pool.length || list.length))];
}
