/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#18181B",
        pewter: "#27272A",
        pewter2: "#3F3F46",
        pewter3: "#52525B",
        gold: "#D4AF37",
        goldSoft: "#C9A227",
        goldDeep: "#A8862A",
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
        lift: "0 2px 8px rgba(0,0,0,0.35), 0 12px 32px rgba(0,0,0,0.28)",
      },
    },
  },
  plugins: [],
};
