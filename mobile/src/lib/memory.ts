/** A shuffled deck of `pairs` pairs. Each card is { id, face } where face indexes the icon list. */
export function makeDeck(pairs: number, rng: () => number = Math.random) {
  const cards = Array.from({ length: pairs * 2 }, (_, i) => ({ id: i, face: i % pairs }));
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
