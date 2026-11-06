const addDays = (ymd, n) => new Date(Date.parse(`${ymd}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

const MOODS = [3, 2, 3, 4, 4]; // oldest -> yesterday: a gentle upward arc
const NOTES = ["Busy week, but okay.", "Felt a bit drained today.", "Slept better, felt steadier.", "A walk really helped.", "Proud of myself for showing up."];
const EMOTIONS = [["tired"], ["stressed", "tired"], ["calm"], ["hopeful"], ["grateful", "calm"]];

/** 5 consecutive past days ending yesterday => streak 5; checking in today makes it 6. */
export function buildDemoSeed(userId, today) {
  const checkins = MOODS.map((mood, i) => ({
    user_id: userId,
    mood,
    emotions: EMOTIONS[i],
    note: NOTES[i],
    local_date: addDays(today, i - 5),
  }));
  const activities = [
    { user_id: userId, type: "breathe", xp: 15, local_date: addDays(today, -2) },
    { user_id: userId, type: "breathe", xp: 15, local_date: addDays(today, -1) },
  ];
  const conversations = [
    {
      title: "Winding down after work",
      messages: [
        ["user", "I’m wiped out after work and my head won’t switch off."],
        ["assistant", "That sounds exhausting. Want to try a few slow breaths together, or would you rather talk through what’s still spinning?"],
        ["user", "Let’s breathe."],
      ],
    },
    {
      title: "Feeling proud",
      messages: [
        ["user", "I actually went for a walk today."],
        ["assistant", "That’s lovely, and I noticed your mood lifted this week. What did the walk give you?"],
      ],
    },
  ];
  return { checkins, activities, conversations };
}
