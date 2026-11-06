import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Header } from "@/components/header";
import { Icon, type IconName } from "@/components/icons";
import { Button, PressScale, success, tap } from "@/components/ui";
import { makeDeck } from "@/lib/memory";
import { colors } from "@/theme/tokens";

const FACES: IconName[] = ["heart", "star", "flame", "wind", "bell", "sprout"];

export default function Memory() {
  const [deck, setDeck] = useState(() => makeDeck(FACES.length));
  const [open, setOpen] = useState<number[]>([]); // indices face up, not yet matched
  const [matched, setMatched] = useState<number[]>([]); // faces found
  const [moves, setMoves] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const done = matched.length === FACES.length;
  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || matched.includes(deck[i].face)) return;
    tap();
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    setMoves((m) => m + 1);
    if (deck[next[0]].face === deck[next[1]].face) {
      success();
      setMatched((m) => [...m, deck[i].face]);
      setOpen([]);
    } else {
      timer.current = setTimeout(() => setOpen([]), 900); // ponytail: fixed 900 ms peek, make it a setting only if testers ask
    }
  };
  const again = () => { clearTimeout(timer.current); setDeck(makeDeck(FACES.length)); setOpen([]); setMatched([]); setMoves(0); };

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <Header title="Memory pairs" />
      <View className="flex-1 px-5 pt-2">
        <Text accessibilityLiveRegion="polite" className="mb-4 text-center font-body text-base text-muted">
          {done ? `All found in ${moves} moves. Nicely done.` : `Match the pairs at your own pace · ${moves} ${moves === 1 ? "move" : "moves"}`}
        </Text>
        <View className="flex-row flex-wrap justify-between gap-y-3">
          {deck.map((c, i) => {
            const up = open.includes(i) || matched.includes(c.face);
            return (
              <PressScale
                key={c.id}
                accessibilityLabel={up ? `Card ${i + 1}, ${FACES[c.face]}${matched.includes(c.face) ? ", matched" : ""}` : `Card ${i + 1}, face down`}
                onPress={() => flip(i)}
                className={`aspect-square w-[31%] rounded-card ${up ? "border border-line bg-sage-soft" : "bg-sage"}`}
              >
                {up && <Icon name={FACES[c.face]} color={colors.sageDark} size={32} />}
              </PressScale>
            );
          })}
        </View>
        <View className="mt-6">
          <Button variant={done ? "primary" : "soft"} label={done ? "Play again" : "New game"} onPress={again} />
        </View>
      </View>
    </SafeAreaView>
  );
}
