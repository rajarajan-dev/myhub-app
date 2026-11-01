import {
  MD3DarkTheme,
  MD3LightTheme,
  configureFonts,
} from "react-native-paper";
import { APP_COLORS, PAPER_FONT_CONFIG } from "@/constants/app";

const fonts = configureFonts({ config: PAPER_FONT_CONFIG });

export const DIALOG_SURFACE_STYLE = {
  backgroundColor: APP_COLORS.white,
  borderRadius: 8,
} as const;

export function createMyHubPaperTheme(isDark: boolean) {
  const base = isDark ? MD3DarkTheme : MD3LightTheme;
  return {
    ...base,
    roundness: 12,
    fonts,
    colors: {
      ...base.colors,
      primary: APP_COLORS.primary,
      onPrimary: APP_COLORS.white,
      primaryContainer: isDark ? "#1E3A8A" : APP_COLORS.primaryLight,
      onPrimaryContainer: isDark ? "#DBEAFE" : APP_COLORS.primaryDark,
      background: isDark ? "#0F172A" : APP_COLORS.background,
      onBackground: isDark ? "#F8FAFC" : APP_COLORS.textPrimary,
      surface: isDark ? "#1E293B" : APP_COLORS.surface,
      onSurface: isDark ? "#F8FAFC" : APP_COLORS.textPrimary,
      onSurfaceVariant: isDark ? "#CBD5E1" : APP_COLORS.textSecondary,
      secondary: APP_COLORS.notes,
      tertiary: APP_COLORS.links,
      outline: isDark ? "#475569" : APP_COLORS.border,
      error: APP_COLORS.highPriority,
    },
  };
}
