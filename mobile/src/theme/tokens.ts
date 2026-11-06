export const colors = {
  cream: "#FBF7F2",
  card: "#FFFFFF",
  sage: "#3D6B52",
  sageDark: "#2F5641",
  sageSoft: "#E4EFE8",
  peach: "#F2B8A0",
  peachSoft: "#FBE6DC",
  blush: "#E58E78",
  ink: "#1F2924",
  muted: "#526059",
  line: "#E2DCD3",
  danger: "#B43C2F",
};
// Sol's mood palettes, keyed by check-in mood 1..5 (3 = the default peach).
export type OrbPalette = { light: string; mid: string; dark: string; cheek: string };
export const orb: Record<1 | 2 | 3 | 4 | 5, OrbPalette> = {
  1: { light: "#E6E0F5", mid: "#B9ADDC", dark: "#9A8CC8", cheek: "#A090CC" }, // rough: soft lavender
  2: { light: "#DCE8F5", mid: "#A7C1E0", dark: "#86A6CF", cheek: "#7F9CC8" }, // low: calm blue
  3: { light: "#FBE6DC", mid: "#F2B8A0", dark: "#E9A58B", cheek: "#E58E78" }, // okay: warm peach
  4: { light: "#E4EFE8", mid: "#A8C9B3", dark: "#86B096", cheek: "#7CA58B" }, // good: sage
  5: { light: "#FFF1CC", mid: "#F7D27A", dark: "#EDB951", cheek: "#E8A24A" }, // great: sunny gold
};
// 4-pt spacing scale
export const space = (n: number) => n * 4;
