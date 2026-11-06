import * as Haptics from "expo-haptics";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

export const tap = () => Haptics.selectionAsync().catch(() => {});
export const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

type BtnProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "soft" | "ghost";
  loading?: boolean;
  disabled?: boolean;
};

export function Button({ label, onPress, variant = "primary", loading, disabled }: BtnProps) {
  const styles = {
    primary: "bg-sage-dark",
    soft: "bg-sage-soft",
    ghost: "bg-transparent",
  }[variant];
  const text = variant === "primary" ? "text-white" : "text-sage-dark";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || !!loading }}
      disabled={disabled || loading}
      onPress={() => {
        tap();
        onPress();
      }}
      className={`min-h-[52px] items-center justify-center rounded-full px-6 active:opacity-80 ${styles} ${disabled ? "opacity-50" : ""}`}
    >
      {loading ? <ActivityIndicator color={variant === "primary" ? "#fff" : "#5E8470"} /> : <Text className={`font-bold text-base ${text}`}>{label}</Text>}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        tap();
        onPress();
      }}
      className={`min-h-[44px] justify-center rounded-full border px-4 ${selected ? "border-sage-dark bg-sage-soft" : "border-line bg-card"}`}
    >
      <Text className={`font-medium text-[15px] ${selected ? "text-sage-dark" : "text-ink"}`}>{label}</Text>
    </Pressable>
  );
}

export function Dots({ count, index }: { count: number; index: number }) {
  return (
    <View className="flex-row gap-2" accessibilityLabel={`Step ${index + 1} of ${count}`}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} className={`h-2 rounded-full ${i === index ? "w-6 bg-sage-dark" : "w-2 bg-line"}`} />
      ))}
    </View>
  );
}
