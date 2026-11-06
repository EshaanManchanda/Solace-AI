import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Icon } from "@/components/icons";
import { colors } from "@/theme/tokens";

export function Header({ title }: { title: string }) {
  const router = useRouter();
  return (
    <View className="flex-row items-center px-2 py-1">
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => router.back()} className="h-11 w-11 items-center justify-center">
        <Icon name="back" color={colors.ink} size={22} />
      </Pressable>
      <Text accessibilityRole="header" className="font-heading text-2xl text-ink">{title}</Text>
    </View>
  );
}
