/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./app.json"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#2563EB",
          dark: "#1D4ED8",
          light: "#EFF6FF",
        },
        feature: {
          todos: "#2563EB",
          notes: "#F59E0B",
          links: "#10B981",
        },
        background: "#F8FAFC",
        surface: "#FFFFFF",
        text: {
          primary: "#0F172A",
          secondary: "#64748B",
          placeholder: "#94A3B8",
        },
        border: "#E2E8F0",
        disabled: "#CBD5E1",
        status: {
          success: "#16A34A",
          warning: "#F59E0B",
          highPriority: "#EF4444",
          info: "#2563EB",
          overdue: "#DC2626",
        },
      },
      fontFamily: {
        sans: ["Inter_400Regular"],
        "sans-medium": ["Inter_500Medium"],
        "sans-semibold": ["Inter_600SemiBold"],
        "sans-bold": ["Inter_700Bold"],
      },
      fontSize: {
        screenTitle: ["24px", { lineHeight: "32px" }],
        sectionHeading: ["18px", { lineHeight: "28px" }],
        cardTitle: ["16px", { lineHeight: "24px" }],
        body: ["14px", { lineHeight: "20px" }],
        secondary: ["12px", { lineHeight: "16px" }],
        button: ["15px", { lineHeight: "20px" }],
        nav: ["12px", { lineHeight: "16px" }],
      },
    },
  },
  plugins: [],
};
