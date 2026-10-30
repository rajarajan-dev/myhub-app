import {
  MD3LightTheme,
  configureFonts,
} from "react-native-paper";

const fonts = configureFonts({
  config: {
    headlineSmall: {
      fontFamily: "Inter_700Bold",
      fontWeight: "700",
      fontSize: 24,
      lineHeight: 32,
      letterSpacing: 0,
    },
    bodyMedium: {
      fontFamily: "Inter_400Regular",
      fontWeight: "400",
      fontSize: 14,
      lineHeight: 20,
      letterSpacing: 0,
    },
    labelLarge: {
      fontFamily: "Inter_600SemiBold",
      fontWeight: "600",
      fontSize: 15,
      lineHeight: 20,
      letterSpacing: 0,
    },
  },
});

export const myHubPaperTheme = {
  ...MD3LightTheme,
  roundness: 12,
  fonts,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#2563EB",
    onPrimary: "#FFFFFF",
    primaryContainer: "#EFF6FF",
    onPrimaryContainer: "#1D4ED8",
    background: "#F8FAFC",
    onBackground: "#0F172A",
    surface: "#FFFFFF",
    onSurface: "#0F172A",
    onSurfaceVariant: "#64748B",
    secondary: "#F59E0B",
    tertiary: "#10B981",
    outline: "#E2E8F0",
    error: "#EF4444",
  },
};
