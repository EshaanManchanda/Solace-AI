import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, tap } from "@/components/ui";
import { Icon } from "@/components/icons";
import { colors } from "@/theme/tokens";

const HELP = [
  { name: "Tele-MANAS", detail: "Free, 24/7 mental health support", phone: "14416" },
  { name: "KIRAN helpline", detail: "Government mental health helpline, 24/7", phone: "18005990019" },
  { name: "Emergency services", detail: "If you or someone is in immediate danger", phone: "112" },
];

const TOOLS = [
  { title: "5-4-3-2-1 grounding", body: "Notice 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell and 1 you can taste. It brings you back to the present." },
  { title: "Box breathing", body: "Breathe in for 4, hold for 4, out for 4. Repeat four times. Or let Solace guide you from the Breathe screen." },
  { title: "Name it to tame it", body: "Put the feeling into words: “I feel overwhelmed because…”. Naming an emotion often softens it." },
  { title: "A wind-down for sleep", body: "Dim lights and screens 30 minutes before bed, jot down tomorrow’s worries, then try slow breathing." },
  { title: "The two-minute reset", body: "Stand up, roll your shoulders, drink some water, look out of a window. Small resets add up." },
];

export default function Resources() {
  const router = useRouter();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-row items-center px-2 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => router.back()} className="h-11 w-11 items-center justify-center">
          <Icon name="back" color={colors.ink} size={22} />
        </Pressable>
        <Text accessibilityRole="header" className="font-heading text-2xl text-ink">Resources</Text>
      </View>
      <ScrollView contentContainerClassName="gap-3 px-5 pb-8 pt-2">
        <Text className="font-heading text-xl text-ink">Talk to someone</Text>
        {HELP.map((h) => (
          <View key={h.name} className="rounded-card border border-line bg-card p-4">
            <Text className="font-medium text-base text-ink">{h.name}</Text>
            <Text className="mt-0.5 font-body text-sm text-muted">{h.detail}</Text>
            <View className="mt-3"><Button variant="soft" label={`Call ${h.phone}`} onPress={() => Linking.openURL(`tel:${h.phone}`)} /></View>
          </View>
        ))}
        <View className="rounded-card bg-sage-soft p-4">
          <Text className="font-medium text-base text-ink">Find a therapist near you</Text>
          <Text className="mt-0.5 font-body text-sm text-muted">Opens a map search for counsellors and therapists around you.</Text>
          <View className="mt-3"><Button label="Search on Maps" onPress={() => Linking.openURL("https://www.google.com/maps/search/therapist+near+me")} /></View>
        </View>

        <Text className="mt-3 font-heading text-xl text-ink">Calming tools</Text>
        {TOOLS.map((t, i) => (
          <Pressable
            key={t.title}
            accessibilityRole="button"
            accessibilityState={{ expanded: open === i }}
            onPress={() => { tap(); setOpen(open === i ? null : i); }}
            className="rounded-card border border-line bg-card p-4"
          >
            <View className="flex-row items-center justify-between">
              <Text className="flex-1 font-medium text-base text-ink">{t.title}</Text>
              <Text className="text-lg text-muted">{open === i ? "−" : "+"}</Text>
            </View>
            {open === i && <Text className="mt-2 font-body text-base leading-6 text-muted">{t.body}</Text>}
          </Pressable>
        ))}
        <Text className="mt-2 text-center font-body text-xs text-muted">Solace is a companion, not a substitute for professional care.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
