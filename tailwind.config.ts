import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "#1D9E75",
          dark: "#178a66",
          light: "#e8f7f1",
        },
        accent: {
          DEFAULT: "#378ADD",
          dark: "#2d74c4",
          light: "#ebf3fc",
        },
      },
      fontFamily: {
        sans: ["var(--font-noto-sans-tc)", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
