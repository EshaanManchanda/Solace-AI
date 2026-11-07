import * as Haptics from "expo-haptics";
import { type ReactNode, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View, Switch } from "react-native";
import Animated, { Easing, FadeInDown, Keyframe, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from "react-native-reanimated";
import { colors } from "@/theme/tokens";
import { api } from "@/lib/api";
import { playSound, type SoundName } from "@/lib/sound";
import { cssInterop } from "nativewind";

// NativeWind only styles registered components; Reanimated ones need this or className is dropped.
cssInterop(Animated.View, { className: "style" });
cssInterop(Animated.Text, { className: "style" });

export const tap = () => Haptics.selectionAsync().catch(() => {});
export const success = (sound: SoundName = "chime") => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  playSound(sound);
};

const SNAPPY = { stiffness: 400, damping: 30 };

/** Pressable that springs to 0.97 on press. `className` styles the outer (scaling) box; `inner` the hit area. */
export function PressScale({
  className = "",
  inner = "flex-1 items-center justify-center",
  onPress,
  disabled,
  children,
  ...a11y
}: {
  className?: string;
  inner?: string;
  onPress: () => void;
  disabled?: boolean;
  children: ReactNode;
  accessibilityLabel?: string;
  accessibilityState?: { selected?: boolean; disabled?: boolean };
}) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={style} className={className}>
      <Pressable
        accessibilityRole="button"
        {...a11y}
        disabled={disabled}
        onPressIn={() => !reduce && (s.value = withSpring(0.97, SNAPPY))}
        onPressOut={() => (s.value = withSpring(1, SNAPPY))}
        onPress={onPress}
        className={inner}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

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
    <PressScale
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || !!loading }}
      disabled={disabled || loading}
      onPress={() => {
        tap();
        if (variant === "primary") playSound("tap");
        onPress();
      }}
      className={`min-h-[52px] rounded-full px-6 ${styles} ${disabled ? "opacity-50" : ""}`}
    >
      {loading ? <ActivityIndicator color={variant === "primary" ? colors.card : colors.sageDark} /> : <Text className={`text-center font-bold text-base ${text}`}>{label}</Text>}
    </PressScale>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <PressScale
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => {
        tap();
        onPress();
      }}
      className={`min-h-[44px] rounded-full border px-4 ${selected ? "border-sage-dark bg-sage-soft" : "border-line bg-card"}`}
    >
      <Text className={`font-medium text-[15px] ${selected ? "text-sage-dark" : "text-ink"}`}>{label}</Text>
    </PressScale>
  );
}

function Dot({ active }: { active: boolean }) {
  const s = useSharedValue(active ? 3 : 1);
  useEffect(() => {
    s.value = withSpring(active ? 3 : 1, { stiffness: 200, damping: 24 });
  }, [active, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: s.value }] }));
  return <Animated.View style={style} className={`h-2 w-2 rounded-full ${active ? "bg-sage-dark" : "bg-line"}`} />;
}

export function Dots({ count, index }: { count: number; index: number }) {
  return (
    <View className="flex-row items-center gap-4" accessibilityLabel={`Step ${index + 1} of ${count}`}>
      {Array.from({ length: count }).map((_, i) => (
        <Dot key={i} active={i === index} />
      ))}
    </View>
  );
}

/** Shared staggered entrance: spring, y 16 -> 0, 80ms apart. */
export const rise = (i = 0) => FadeInDown.delay(i * 80).springify().stiffness(200).damping(24);

/** Pulsing placeholder block for loading states (opacity only; static under reduced motion). */
export function Skeleton({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const o = useSharedValue(0.5);
  useEffect(() => {
    if (!reduce) o.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
  }, [reduce, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={style} className={`rounded-card bg-sage-soft ${className}`} />;
}

/** Shown only for the seeded demo account, so sample data is never mistaken for real history. */
export function DemoPill() {
  const [demo, setDemo] = useState(false);
  useEffect(() => {
    api<{ is_demo?: boolean }>("/profile").then((p) => setDemo(!!p.is_demo)).catch(() => {});
  }, []);
  if (!demo) return null;
  return (
    <View className="mt-3 self-start rounded-full bg-sage-soft px-3 py-1.5">
      <Text className="font-body text-xs text-sage-dark">Sample journey · pre-filled demo data</Text>
    </View>
  );
}

// Light celebratory burst: 12 dots fly out from the centre and fade. Skipped under reduced motion.
const BURST = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const r = 90 + (i % 3) * 22;
  return { dx: Math.cos(a) * r, dy: Math.sin(a) * r - 20, color: ["bg-sage", "bg-peach", "bg-sage-dark"][i % 3] };
});

export function Confetti() {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="absolute inset-0 items-center justify-center">
      {BURST.map((b, i) => (
        <Animated.View
          key={i}
          className={`absolute h-2.5 w-2.5 rounded-full ${b.color}`}
          entering={new Keyframe({
            0: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 0.4 }] },
            100: { opacity: 0, transform: [{ translateX: b.dx }, { translateY: b.dy }, { scale: 1 }], easing: Easing.out(Easing.quad) },
          }).duration(1000).delay(i * 25)}
        />
      ))}
    </View>
  );
}

/** The app's switch. activeThumbColor is what react-native-web reads (it ignores thumbColor when on), so both are set. */
export function Toggle({ label, value, onChange, disabled }: { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const thumb = { thumbColor: colors.card, activeThumbColor: colors.card } as object;
  return <Switch accessibilityLabel={label} value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: colors.sage, false: colors.line }} {...thumb} />;
}
