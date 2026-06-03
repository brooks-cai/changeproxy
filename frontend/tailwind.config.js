// Author: caizh <brookstscai@gmail.com>

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: "#1a1f2e",
        panel: "#242938",
        card: "#2d3347",
        border: "#3a4157",
        accent: "#4f8ef7",
        "accent-hover": "#3a7ae8",
        success: "#34d399",
        danger: "#f87171",
        muted: "#8892a4",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "translateY(0)" } },
      },
      animation: {
        "fade-in": "fade-in 0.2s ease-out",
      },
    },
  },
  plugins: [],
}
