import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F4F5F2",
        ink: "#18212B",
        mute: "#5F6B76",
        line: "#DADDD6",
        danger: "#B42318",
        brand: { DEFAULT: "#2F5D50", dark: "#244A40" },
      },
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
