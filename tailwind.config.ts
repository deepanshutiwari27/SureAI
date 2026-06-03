import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#17120f",
        muted: "#6f6358",
        line: "#17120f",
        canvas: "#fff7d8",
        night: "#201816",
        "night-panel": "#2b211e",
        "night-line": "#4b3d36",
        forest: "#ff654f",
        moss: "#e84f3e",
        sidebar: "#17120f",
        "sidebar-hover": "#2a211e",
        "sidebar-border": "#fff1bd"
      },
      boxShadow: {
        panel: "6px 6px 0 #17120f",
        "panel-lg": "10px 10px 0 #17120f"
      },
      fontFamily: {
        sans: ['"Trebuchet MS"', '"Arial Rounded MT Bold"', "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Impact", '"Arial Black"', '"Trebuchet MS"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"Courier New"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"]
      }
    }
  },
  plugins: []
};

export default config;
