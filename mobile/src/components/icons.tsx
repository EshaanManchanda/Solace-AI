import Svg, { Path } from "react-native-svg";

const PATHS = {
  home: ["M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"],
  chat: ["M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12z"],
  sprout: ["M12 21V11", "M12 11c0-3.5 2.5-6 7-6 0 4-2.5 6.5-7 6", "M12 14c0-3-2-5-6-5 0 3.5 2 5.5 6 5"],
  heart: ["M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"],
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, color, size = 24, filled = false }: { name: IconName; color: string; size?: number; filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden importantForAccessibility="no">
      {PATHS[name].map((d) => (
        <Path key={d} d={d} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill={filled && name !== "sprout" ? color : "none"} fillOpacity={0.18} />
      ))}
    </Svg>
  );
}
