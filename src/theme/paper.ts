import {
  MD3LightTheme,
  configureFonts,
} from "react-native-paper";
import { APP_COLORS, PAPER_FONT_CONFIG } from "@/constants/app";

const fonts = configureFonts({ config: PAPER_FONT_CONFIG });

export const myHubPaperTheme = {
  ...MD3LightTheme,
  roundness: 12,
  fonts,
  colors: {
    ...MD3LightTheme.colors,
    primary: APP_COLORS.primary,
    onPrimary: APP_COLORS.white,
    primaryContainer: APP_COLORS.primaryLight,
    onPrimaryContainer: APP_COLORS.primaryDark,
    background: APP_COLORS.background,
    onBackground: APP_COLORS.textPrimary,
    surface: APP_COLORS.surface,
    onSurface: APP_COLORS.textPrimary,
    onSurfaceVariant: APP_COLORS.textSecondary,
    secondary: APP_COLORS.notes,
    tertiary: APP_COLORS.links,
    outline: APP_COLORS.border,
    error: APP_COLORS.highPriority,
  },
};
