/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class", // light-only app; avoids NativeWind "media" color-scheme error on web
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        cream: "#FBF7F2",
        card: "#FFFFFF",
        sage: { DEFAULT: "#3D6B52", dark: "#2F5641", soft: "#E4EFE8" },
        peach: { DEFAULT: "#F2B8A0", soft: "#FBE6DC" },
        ink: "#1F2924",
        muted: "#526059",
        line: "#E2DCD3",
        danger: "#B43C2F",
      },
      fontFamily: {
        heading: ["Fraunces_600SemiBold"],
        body: ["Inter_400Regular"],
        medium: ["Inter_500Medium"],
        bold: ["Inter_600SemiBold"],
      },
      borderRadius: { card: "12px", sheet: "24px" },
    },
  },
  future: { hoverOnlyWhenSupported: true },
  plugins: [],
};
