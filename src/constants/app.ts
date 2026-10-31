import type { ImageSource } from "expo-image";

export const APP_COLORS = {
  primary: "#2563EB",
  primaryDark: "#1D4ED8",
  primaryLight: "#EFF6FF",
  background: "#F8FAFC",
  surface: "#FFFFFF",
  white: "#FFFFFF",
  textPrimary: "#0F172A",
  textSecondary: "#64748B",
  textPlaceholder: "#94A3B8",
  textOnFeature: "#334155",
  border: "#E2E8F0",
  disabled: "#CBD5E1",
  todos: "#2563EB",
  notes: "#F59E0B",
  links: "#10B981",
  notesLight: "#FFFBEB",
  linksLight: "#ECFDF5",
  success: "#16A34A",
  warning: "#F59E0B",
  highPriority: "#EF4444",
  overdue: "#DC2626",
} as const;

export const STORAGE_KEYS = {
  onboardingComplete: "myhub:onboarding-complete",
  languageSelected: "myhub:language-selected",
  appSettings: "myhub:app-settings",
} as const;

export const DATA_METADATA_KEYS = {
  googleDriveAccount: "google-drive-account-v1",
  googleDriveLastBackup: "google-drive-last-backup-v1",
} as const;

export const APP_NAME = "MyHub";

export type OnboardingSlide = {
  image: ImageSource;
  imageSize: { width: number; height: number };
};

export const ONBOARDING_SLIDES = [
  {
    image: require("@/assets/onboarding/01_app_logo.png"),
    imageSize: { width: 176, height: 144 },
  },
  {
    image: require("@/assets/onboarding/02_todos_illustration.png"),
    imageSize: { width: 300, height: 246 },
  },
  {
    image: require("@/assets/onboarding/03_notes_illustration.png"),
    imageSize: { width: 300, height: 246 },
  },
  {
    image: require("@/assets/onboarding/04_links_illustration.png"),
    imageSize: { width: 300, height: 246 },
  },
  {
    image: require("@/assets/onboarding/05_google_drive_sync_illustration.png"),
    imageSize: { width: 300, height: 246 },
  },
] as const satisfies readonly OnboardingSlide[];

export const ONBOARDING_LAYOUT = {
  pageHorizontalPadding: 32,
  maximumDescriptionWidth: 320,
  logoTitleSpacing: 18,
  titleSpacing: 24,
  descriptionSpacing: 12,
  activePaginationDotWidth: 22,
  paginationDotSize: 8,
  buttonHeight: 48,
  buttonGap: 12,
  buttonBorderRadius: 12,
  footerHorizontalPadding: 24,
  footerBottomPadding: 16,
  footerTopPadding: 8,
  paginationBottomSpacing: 24,
} as const;

export const PAPER_FONT_CONFIG = {
  headlineSmall: {
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: 0,
  },
  titleLarge: {
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    fontSize: 22,
    lineHeight: 28,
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
} as const;
