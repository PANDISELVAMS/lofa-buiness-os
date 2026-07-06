/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          950: "#05060a",
          900: "#0a0d16",
          850: "#0e1220",
          800: "#131829",
          700: "#1c2338",
        },
        brand: {
          purple: "#7c5cff",
          blue: "#3b82f6",
          green: "#22c55e",
        },
      },
      boxShadow: {
        glow: "0 0 40px -10px rgba(124, 92, 255, 0.35)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};
