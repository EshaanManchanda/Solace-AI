import Svg, { Path } from "react-native-svg";

const PATHS = {
  home: ["M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"],
  chat: ["M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12z"],
  sprout: ["M12 21V11", "M12 11c0-3.5 2.5-6 7-6 0 4-2.5 6.5-7 6", "M12 14c0-3-2-5-6-5 0 3.5 2 5.5 6 5"],
  edit: ["M12 20h9", "M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"],
  wind: ["M9.59 4.59A2 2 0 1 1 11 8H2", "M12.59 19.41A2 2 0 1 0 14 16H2", "M17.73 7.73A2.5 2.5 0 1 1 19.5 12H2"],
  book: ["M4 19.5A2.5 2.5 0 0 1 6.5 17H20", "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"],
  bell: ["M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9", "M13.73 21a2 2 0 0 1-3.46 0"],
  logout: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"],
  trash: ["M3 6h18", "M8 6V4h8v2", "M19 6l-1 14H6L5 6"],
  close: ["M18 6L6 18", "M6 6l12 12"],
  flame: ["M12 22c4 0 7-3 7-7 0-3-2-5-3-8-1 2-2 3-4 3 0-3-1-5-3-7 0 4-4 6-4 12 0 4 3 7 7 7z"],
  star: ["M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"],
  back: ["M19 12H5", "M12 19l-7-7 7-7"],
  chevron: ["M9 18l6-6-6-6"],
  up: ["M12 19V5", "M5 12l7-7 7 7"],
  lock: ["M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z", "M8 11V7a4 4 0 0 1 8 0v4"],
  music: ["M9 18V5l12-2v13", "M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z", "M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"],
  timer: ["M12 8v5l3 2", "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "M9 2h6"],
  game: ["M5 9h14a3 3 0 0 1 3 3v3a3 3 0 0 1-5.2 2L15 15H9l-1.8 2A3 3 0 0 1 2 15v-3a3 3 0 0 1 3-3z", "M7 11v3", "M5.5 12.5h3", "M16 12h.01", "M18 14h.01"],
  heart: ["M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"],
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, color, size = 24, filled = false }: { name: IconName; color: string; size?: number; filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      {PATHS[name].map((d) => (
        <Path key={d} d={d} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill={filled && name !== "sprout" ? color : "none"} fillOpacity={0.18} />
      ))}
    </Svg>
  );
}
