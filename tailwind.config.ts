import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#070709",
        surface: "#111217",
        surfaceElevated: "#181A22",
        gold: "#F5C563",
        netease: "#E60026",
        qqmusic: "#18C97E",
        spotify: "#1DB954",
        apple: "#FA243C",
      },
      animation: {
        "spin-slow": "spin 18s linear infinite",
        "pulse-subtle": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      boxShadow: {
        vinyl: "0 20px 60px -15px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.06)",
        glowGold: "0 0 40px -10px rgba(245, 197, 99, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
