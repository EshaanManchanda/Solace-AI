import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Header } from "@/components/header";
import { Button, tap } from "@/components/ui";
import { elapsed, fmt } from "@/lib/stopwatch";

export default function Stopwatch() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [banked, setBanked] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const [now, setNow] = useState(Date.now());
  const running = startedAt !== null;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [running]);

  const total = elapsed(startedAt, banked, now);
  const toggle = () => {
    tap();
    const t = Date.now();
    if (running) { setBanked(elapsed(startedAt, banked, t)); setStartedAt(null); }
    else { setNow(t); setStartedAt(t); }
  };
  const reset = () => { setStartedAt(null); setBanked(0); setLaps([]); };

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <Header title="Stopwatch" />
      <View className="items-center px-5 pt-10">
        {/* the reading is only spoken when focused, never per tick */}
        <Text accessibilityLabel={`Elapsed ${fmt(total)}`} style={{ fontVariant: ["tabular-nums"] }} className="font-heading text-6xl text-ink">{fmt(total)}</Text>
        <View className="mt-8 w-full gap-3">
          <Button label={running ? "Pause" : total > 0 ? "Resume" : "Start"} onPress={toggle} />
          <View className="flex-row gap-3">
            <View className="flex-1"><Button variant="soft" label="Lap" onPress={() => setLaps((l) => [total, ...l])} disabled={!running} /></View>
            <View className="flex-1"><Button variant="soft" label="Reset" onPress={reset} disabled={total === 0} /></View>
          </View>
        </View>
      </View>
      <ScrollView contentContainerClassName="gap-2 px-5 pb-8 pt-6">
        {laps.map((l, i) => (
          <View key={laps.length - i} className="flex-row justify-between rounded-card border border-line bg-card px-4 py-3">
            <Text className="font-body text-base text-muted">Lap {laps.length - i}</Text>
            <Text style={{ fontVariant: ["tabular-nums"] }} className="font-medium text-base text-ink">{fmt(l)}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
