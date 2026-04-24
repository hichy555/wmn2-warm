import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-syne)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "monospace"],
      },
      colors: {
        bg: {
          DEFAULT: "#0a0b0d",
          1: "#111318",
          2: "#181b22",
          3: "#1f232d",
        },
        border: {
          DEFAULT: "#2a2f3d",
          2: "#333a4d",
        },
        accent: {
          DEFAULT: "#4f8ef7",
          2: "#3d7ae0",
        },
      },
    },
  },
  plugins: [],
};
export default config;
