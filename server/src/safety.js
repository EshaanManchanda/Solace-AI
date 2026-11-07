// High-precision explicit self-harm phrases only. Nuanced distress is handled by the LLM's showCrisisResources tool.
const PATTERNS = [
  /\b(kill|killing|hurt|harm)\s+(myself|my\s?self)\b/i,
  /\bsuicid(e|al)\b/i,
  /\b(want|wanna|going|plan(ning)?|wish)(\s+to)?\s+(just\s+)?(die|end\s+(my|it\s+all))\b/i,
  /\bkms\b/i,
  /\bdon['’]?t\s+want\s+to\s+wake\s+up\b/i,
  /\bend(ing)?\s+my\s+(own\s+)?life\b/i,
  /\btake\s+my\s+(own\s+)?life\b/i,
  /\bdon['’]?t\s+want\s+to\s+(be\s+alive|live|exist)\b/i,
  /\bbetter\s+off\s+(dead|without\s+me)\b/i,
  /\bself[- ]?harm\b/i,
  /\bcut(ting)?\s+myself\b/i,
];

export const isCrisis = (text = "") => PATTERNS.some((p) => p.test(text));

export const CRISIS_REPLY =
  "I'm really glad you told me, and I'm so sorry it feels this heavy. You deserve support from a real person right now. " +
  "Please reach out to Tele-MANAS at 14416 (free, 24/7), or call 112 if you're in immediate danger. " +
  "I'm here with you too.";
