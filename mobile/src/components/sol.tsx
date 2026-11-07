import { useEffect, useId } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { colors, orb } from "@/theme/tokens";
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

// Face per mood (0 = default smile): mouth curve, eye height, eye y.
const FACE: Record<number, { mouth: string; ry: number; ey: number }> = {
  0: { mouth: "M40 60 Q50 68 60 60", ry: 5.5, ey: 46 },
  1: { mouth: "M40 66 Q50 57 60 66", ry: 3.8, ey: 49 },
  2: { mouth: "M41 64 Q50 60 59 64", ry: 4.6, ey: 48 },
  3: { mouth: "M42 62 Q50 65 58 62", ry: 5.5, ey: 46 },
  4: { mouth: "M40 60 Q50 68 60 60", ry: 5.5, ey: 46 },
  5: { mouth: "M37 57 Q50 75 63 57", ry: 6.5, ey: 45 },
};

/** Sol: the soft glowing orb companion. `mood` (1-5) sets colour AND face; `tint` sets colour only; `level` raises glow; `celebrate` hops once. */
export function Sol({ size = 120, level = 1, celebrate = false, mood = null, tint = null }: { size?: number; level?: number; celebrate?: boolean; mood?: number | null; tint?: number | null }) {
  const pal = orb[(tint ?? mood ?? 3) as 1 | 2 | 3 | 4 | 5] ?? orb[3];
  const face = FACE[mood ?? 0] ?? FACE[0];
  // unique gradient ids: duplicate ids across mounted screens break url(#id) fills on web
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gid = `g${uid}`;
  const bid = `b${uid}`;
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  const blink = useSharedValue(1);
  const hop = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    t.value = withRepeat(withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.sin) }), -1, true);
    // quick blink, then a ~4s pause
    blink.value = withRepeat(
      withSequence(withDelay(4000, withTiming(0.1, { duration: 90 })), withTiming(1, { duration: 120 })),
      -1,
    );
  }, [reduce, t, blink]);

  useEffect(() => {
    if (!celebrate || reduce) return;
    hop.value = withSequence(withSpring(1, { stiffness: 400, damping: 12 }), withSpring(0, { stiffness: 200, damping: 14 }));
  }, [celebrate, reduce, hop]);

  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: -hop.value * size * 0.12 }, { scale: 1 + t.value * 0.06 + hop.value * 0.08 }],
  }));
  const glow = 0.25 + Math.min(level, 10) * 0.05;
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow + t.value * 0.2 + hop.value * 0.2, transform: [{ scale: 1.1 + t.value * 0.15 }] }));
  const eyeL = useAnimatedProps(() => ({ ry: face.ry * blink.value }));

  return (
    <Animated.View
      accessible
      accessibilityLabel="Sol, your companion"
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      {/* static layout on a plain View, animation alone on the Animated.View: mixing them dropped the static part on the Android release build */}
      <View pointerEvents="none" style={{ position: "absolute", width: size, height: size }}>
       <Animated.View style={glowStyle}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={gid} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={pal.mid} stopOpacity="0.9" />
              <Stop offset="1" stopColor={pal.mid} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="50" fill={`url(#${gid})`} />
        </Svg>
       </Animated.View>
      </View>
      <Animated.View style={body}>
        <Svg width={size * 0.64} height={size * 0.64} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={bid} cx="40%" cy="35%" r="70%">
              <Stop offset="0" stopColor={pal.light} />
              <Stop offset="0.6" stopColor={pal.mid} />
              <Stop offset="1" stopColor={pal.dark} />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="46" fill={`url(#${bid})`} />
          <AnimatedEllipse cx="36" cy={face.ey} rx="4" ry={face.ry} fill={colors.ink} animatedProps={eyeL} />
          <AnimatedEllipse cx="64" cy={face.ey} rx="4" ry={face.ry} fill={colors.ink} animatedProps={eyeL} />
          <Path d={face.mouth} stroke={colors.ink} strokeWidth="3" strokeLinecap="round" fill="none" />
          <Ellipse cx="28" cy="58" rx="5" ry="3" fill={pal.cheek} opacity="0.5" />
          <Ellipse cx="72" cy="58" rx="5" ry="3" fill={pal.cheek} opacity="0.5" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}
