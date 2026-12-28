/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        /* Pixel-poster theme: cream paper, ink, three primaries. */
        obsidian: "#FFF0DC", // page paper
        pewter: "#F8E9CD", // raised surface
        pewter2: "#E7D3AB", // hairline borders
        pewter3: "#D3B983", // hover borders
        gold: "#FF8F2B", // primary accent (orange)
        goldSoft: "#E86F17",
        goldDeep: "#C9610F",
        ink: "#07080F",
        posterRed: "#E8382C",
        posterBlue: "#1F4BFF",
        /* Inverted zinc scale: the components were written dark-theme, so the
           same class names now mean light-theme values. */
        zinc: {
          100: "#07080F",
          200: "#26221B",
          300: "#4A4237",
          400: "#7A6F5C",
          500: "#9A8E77",
          600: "#B8AA8E",
          700: "#E7D3AB",
          800: "#F8E9CD",
          900: "#FFF7E6",
        },
      },
      fontFamily: {
        sans: [
          "IBM Plex Sans",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
        mono: [
          "IBM Plex Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      boxShadow: {
        lift: "0 2px 0 rgba(7,8,15,0.16), 0 10px 24px rgba(7,8,15,0.10)",
      },
    },
  },
  plugins: [],
};
