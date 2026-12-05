import type { Config } from "tailwindcss";

// PharmaLink design tokens.
// Neutrals: Tailwind's `neutral` ramp (graphite) for every surface and text role
//   primary text  neutral-900 · secondary neutral-600 · muted neutral-500
// Accent: `brand`, pharmacy green (the green cross outside Egyptian pharmacies).
//   brand-600 is the fill for primary actions (5.8:1 with white text),
//   brand-700 is the ink for accent text on light surfaces.
// Radius: Tailwind defaults (controls rounded-lg 8, cards rounded-xl 12 /
//   rounded-2xl 16). Type: IBM Plex Sans + Plex Sans Arabic, Plex Mono for
//   prices, quantities and order numbers (the printed-receipt signature).
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef7f3",
          100: "#d7ece3",
          200: "#b0d9c8",
          300: "#7fbea5",
          400: "#4a9e7f",
          500: "#1f8462",
          600: "#0f7356",
          700: "#0c5e47",
          800: "#0a4a39",
          900: "#08392d",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-plex-sans)",
          "var(--font-plex-arabic)",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: ["var(--font-plex-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      transitionDuration: {
        DEFAULT: "150ms",
      },
    },
  },
  plugins: [],
};
export default config;
