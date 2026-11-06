import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sol } from "@/components/sol";

export default function SolTab() {
  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 items-center justify-center px-6">
        <Sol size={140} level={1} />
        <Text className="mt-6 font-heading text-3xl text-ink">Talk to Sol</Text>
        <Text className="mt-2 text-center font-body text-base text-muted">A gentle conversation, whenever you need it.</Text>
      </View>
    </SafeAreaView>
  );
}
