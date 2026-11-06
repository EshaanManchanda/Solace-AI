import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { FlatList, Pressable, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import { Button, Dots } from "@/components/ui";

const SLIDES = [
  { title: "A calm place, just for you", body: "Solace helps you notice how you feel and look after yourself, a little each day.", level: 1 },
  { title: "Meet Sol", body: "Your gentle AI companion. Sol listens, remembers how you’ve been, and suggests small things that actually help. Sol isn’t a therapist, and Tele-MANAS 14416 is always there if you need more.", level: 3 },
  { title: "Feel calmer, one small step at a time", body: "Mood check-ins, guided breathing and gentle reminders help you sleep better, stress less and build a routine that feels kind. Private and judgment-free.", level: 6 },
];

export default function Intro() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList>(null);
  const last = index === SLIDES.length - 1;

  const next = () => (last ? router.replace("/questions") : list.current?.scrollToIndex({ index: index + 1 }));

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="items-end px-6 pt-2">
        <Pressable accessibilityRole="button" accessibilityLabel="Skip intro" onPress={() => router.replace("/questions")} className="min-h-[44px] justify-center px-2">
          <Text className="font-medium text-base text-muted">Skip</Text>
        </Pressable>
      </View>
      <FlatList
        ref={list}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s.title}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={{ width }} className="flex-1 items-center justify-center px-8">
            <Sol size={200} level={item.level} />
            <Text className="mt-10 text-center font-heading text-3xl text-ink">{item.title}</Text>
            <Text className="mt-4 text-center font-body text-lg leading-7 text-muted">{item.body}</Text>
          </View>
        )}
      />
      <View className="items-center gap-6 px-6 pb-6">
        <Dots count={SLIDES.length} index={index} />
        <View className="w-full">
          <Button label={last ? "Let’s begin" : "Next"} onPress={next} />
        </View>
      </View>
    </SafeAreaView>
  );
}
