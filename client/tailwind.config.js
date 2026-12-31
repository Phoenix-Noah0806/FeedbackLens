/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f6f7f9",
        ink: "#172033",
        muted: "#667085",
        line: "#e7eaf0",
        accent: {
          50: "#eff7ff",
          100: "#dbeafe",
          500: "#2878d0",
          600: "#1f66b3",
          700: "#19558f",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(16,24,40,.04), 0 8px 24px rgba(16,24,40,.05)",
        drawer: "-12px 0 40px rgba(16,24,40,.18)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
