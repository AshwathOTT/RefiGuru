import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "guru-ink": "#0f172a",
        "guru-sand": "#f5f2eb",
        "guru-mint": "#0ea5e9",
        "guru-gold": "#fbbf24",
      },
      boxShadow: {
        soft: "0 10px 40px rgba(15, 23, 42, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
