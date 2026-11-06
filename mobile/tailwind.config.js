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
        sage: { DEFAULT: "#7FA38B", dark: "#5E8470", soft: "#E3EEE7" },
        peach: { DEFAULT: "#F2B8A0", soft: "#FBE6DC" },
        ink: "#2E3A35",
        muted: "#6F7B75",
        line: "#EAE3DA",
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
