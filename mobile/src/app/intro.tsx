import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { FlatList, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";
import Animated from "react-native-reanimated";
import { Button, Dots, rise } from "@/components/ui";

const SLIDES = [
  { title: "A calm place, just for you", body: "Solace helps you notice how you feel and look after yourself, a little each day.", level: 1 },
  { title: "Meet Sol", body: "Your gentle AI companion. Sol listens, remembers how you’ve been, and suggests small things that actually help. Sol isn’t a therapist, and Tele-MANAS 14416 is always there if you need more.", level: 3 },
  { title: "Feel calmer, one small step at a time", body: "Mood check-ins, guided breathing and gentle reminders help you sleep better, stress less and build a routine that feels kind. Private and judgment-free.", level: 6 },
];

export default function Intro() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const solSize = Math.max(120, Math.min(200, Math.round(height * 0.24))); // shrinks on short screens
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList>(null);
  const last = index === SLIDES.length - 1;

  const next = () => {
    if (last) return router.replace("/questions");
    setIndex(index + 1); // programmatic scrolls don't always fire onMomentumScrollEnd
    list.current?.scrollToIndex({ index: index + 1 });
  };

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
        renderItem={({ item, index: i }) => {
          const active = i === index;
          return (
            <ScrollView style={{ width }} contentContainerClassName="flex-grow items-center justify-center px-8 py-4" showsVerticalScrollIndicator={false}>
              <Sol size={solSize} level={item.level} />
              {/* keyed on active so the text rises in each time its slide settles */}
              <Animated.View key={active ? "on" : "off"} entering={active ? rise(1) : undefined}>
                <View style={{ opacity: active ? 1 : 0 }} className="items-center">
                  <Text className="mt-10 text-center font-heading text-3xl text-ink">{item.title}</Text>
                  <Text className="mt-4 text-center font-body text-lg leading-7 text-muted">{item.body}</Text>
                </View>
              </Animated.View>
            </ScrollView>
          );
        }}
        extraData={index}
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
