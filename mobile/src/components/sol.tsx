import { useEffect, useId } from "react";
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
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

/** Sol: the soft glowing orb companion. `level` raises glow; `celebrate` makes Sol hop once. */
export function Sol({ size = 120, level = 1, celebrate = false }: { size?: number; level?: number; celebrate?: boolean }) {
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
  const eyeL = useAnimatedProps(() => ({ ry: 5.5 * blink.value }));

  return (
    <Animated.View
      accessible
      accessibilityLabel="Sol, your companion"
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      <Animated.View style={[{ position: "absolute", width: size, height: size }, glowStyle]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={gid} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#F2B8A0" stopOpacity="0.9" />
              <Stop offset="1" stopColor="#F2B8A0" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="50" fill={`url(#${gid})`} />
        </Svg>
      </Animated.View>
      <Animated.View style={body}>
        <Svg width={size * 0.64} height={size * 0.64} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={bid} cx="40%" cy="35%" r="70%">
              <Stop offset="0" stopColor="#FBE6DC" />
              <Stop offset="0.6" stopColor="#F2B8A0" />
              <Stop offset="1" stopColor="#E9A58B" />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="46" fill={`url(#${bid})`} />
          <AnimatedEllipse cx="36" cy="46" rx="4" ry="5.5" fill="#2E3A35" animatedProps={eyeL} />
          <AnimatedEllipse cx="64" cy="46" rx="4" ry="5.5" fill="#2E3A35" animatedProps={eyeL} />
          <Path d="M40 60 Q50 68 60 60" stroke="#2E3A35" strokeWidth="3" strokeLinecap="round" fill="none" />
          <Ellipse cx="28" cy="58" rx="5" ry="3" fill="#E58E78" opacity="0.5" />
          <Ellipse cx="72" cy="58" rx="5" ry="3" fill="#E58E78" opacity="0.5" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}
