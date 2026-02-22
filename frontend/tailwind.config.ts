import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/charts/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        hud: {
          bg0: "var(--bg0)",
          bg1: "var(--bg1)",
          panel: "var(--panel)",
          panel2: "var(--panel2)",
          text: "var(--text)",
          muted: "var(--muted)",
          cyan: "var(--cyan)",
          teal: "var(--teal)",
          magenta: "var(--magenta)",
          borderCyan: "var(--borderCyan)",
          borderSoft: "var(--borderSoft)",
        },
        surface: {
          DEFAULT: "#0f172a",
          card: "var(--panel)",
          elevated: "var(--panel2)",
        },
        accent: {
          cyan: "var(--cyan)",
          emerald: "var(--teal)",
          orange: "#f97316",
          violet: "var(--magenta)",
        },
      },
      boxShadow: {
        "hud-glow": "0 0 20px var(--glowCyan)",
        "hud-glow-lg": "0 0 32px var(--glowCyan)",
        "hud-glow-magenta": "0 0 16px var(--glowMagenta)",
      },
      backdropBlur: { xs: "2px" },
      animation: {
        "pulse-soft": "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "fade-in": "fade-in 0.5s ease-out forwards",
        "fade-in-up": "fade-in-up 0.5s ease-out forwards",
        float: "float 4s ease-in-out infinite",
        "glow-pulse": "glow-pulse 2s ease-in-out infinite",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        "glow-pulse": {
          "0%, 100%": { boxShadow: "0 0 20px var(--glowCyan)" },
          "50%": { boxShadow: "0 0 32px var(--glowCyan)" },
        },
      },
      transitionDuration: { 400: "400ms" },
    },
  },
  plugins: [],
};

export default config;
