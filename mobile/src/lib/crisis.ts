// Local copy of server/src/safety.js patterns so the private space can show help without any network call.
// Keep the two lists in sync (both are covered by the same phrase tests).
const PATTERNS = [
  /\b(kill|killing|hurt|harm)\s+(myself|my\s?self)\b/i,
  /\bsuicid(e|al)\b/i,
  /\b(want|going|plan(ning)?|wish)\s+to\s+(die|end\s+(my|it\s+all))\b/i,
  /\bend(ing)?\s+my\s+(own\s+)?life\b/i,
  /\btake\s+my\s+(own\s+)?life\b/i,
  /\bdon['’]?t\s+want\s+to\s+(be\s+alive|live|exist)\b/i,
  /\bbetter\s+off\s+(dead|without\s+me)\b/i,
  /\bself[- ]?harm\b/i,
  /\bcut(ting)?\s+myself\b/i,
];

export const isCrisis = (text = "") => PATTERNS.some((p) => p.test(text));
