import { useEffect } from "react";
import { AccessibilityInfo } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";

/** Sol: the soft glowing orb companion. `level` raises glow intensity. */
export function Sol({ size = 120, level = 1 }: { size?: number; level?: number }) {
  const t = useSharedValue(0);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled || reduce) return;
      t.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
    });
    return () => {
      cancelled = true;
    };
  }, [t]);

  const body = useAnimatedStyle(() => ({ transform: [{ scale: 1 + t.value * 0.06 }] }));
  const glow = 0.25 + Math.min(level, 10) * 0.05;
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow + t.value * 0.2, transform: [{ scale: 1.1 + t.value * 0.15 }] }));

  return (
    <Animated.View
      accessible
      accessibilityLabel="Sol, your companion"
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      <Animated.View style={[{ position: "absolute", width: size, height: size }, glowStyle]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="g" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#F2B8A0" stopOpacity="0.9" />
              <Stop offset="1" stopColor="#F2B8A0" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="50" fill="url(#g)" />
        </Svg>
      </Animated.View>
      <Animated.View style={body}>
        <Svg width={size * 0.64} height={size * 0.64} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="b" cx="40%" cy="35%" r="70%">
              <Stop offset="0" stopColor="#FBE6DC" />
              <Stop offset="0.6" stopColor="#F2B8A0" />
              <Stop offset="1" stopColor="#E9A58B" />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="46" fill="url(#b)" />
          <Ellipse cx="36" cy="46" rx="4" ry="5.5" fill="#2E3A35" />
          <Ellipse cx="64" cy="46" rx="4" ry="5.5" fill="#2E3A35" />
          <Path d="M40 60 Q50 68 60 60" stroke="#2E3A35" strokeWidth="3" strokeLinecap="round" fill="none" />
          <Ellipse cx="28" cy="58" rx="5" ry="3" fill="#E58E78" opacity="0.5" />
          <Ellipse cx="72" cy="58" rx="5" ry="3" fill="#E58E78" opacity="0.5" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}
