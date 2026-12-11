import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        bg: "#0b0e14",
        panel: "#121721",
        panel2: "#182030",
        border: "#232d42",
        accent: "#3b82f6",
        gold: "#f59e0b",
        evo: "#a855f7"
      }
    }
  },
  plugins: []
};

export default config;
