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
  appSettings: "myhub:app-settings",
} as const;

export const APP_NAME = "MyHub";

export const ONBOARDING_ACTIONS = {
  back: "Back",
  next: "Next",
  skip: "Skip",
  getStarted: "Get Started",
  pleaseWait: "Please wait…",
} as const;

export type OnboardingSlide = {
  title: string;
  description: string;
  image: ImageSource;
  imageLabel: string;
  imageSize: { width: number; height: number };
};

export const ONBOARDING_SLIDES = [
  {
    title: "Everything in one place",
    description:
      "Organize your tasks, notes and useful links in one simple place. Keep everything accessible and organized.",
    image: require("@/assets/onboarding/01_app_logo.png"),
    imageLabel: "MyHub logo",
    imageSize: { width: 176, height: 144 },
  },
  {
    title: "Stay on Top of Your Tasks",
    description:
      "Create todos, set due dates, add priorities and track your progress. Never miss an important task.",
    image: require("@/assets/onboarding/02_todos_illustration.png"),
    imageLabel: "Todo list and calendar illustration",
    imageSize: { width: 300, height: 246 },
  },
  {
    title: "Capture Your Thoughts",
    description:
      "Write and organize your notes, ideas, plans and important information. Keep your thoughts in one place.",
    image: require("@/assets/onboarding/03_notes_illustration.png"),
    imageLabel: "Notes and pencil illustration",
    imageSize: { width: 300, height: 246 },
  },
  {
    title: "Save Useful Links",
    description:
      "Save important websites, articles and resources. Access your favourite links whenever you need them.",
    image: require("@/assets/onboarding/04_links_illustration.png"),
    imageLabel: "Saved links illustration",
    imageSize: { width: 300, height: 246 },
  },
  {
    title: "Sync and Backup with Google Drive",
    description:
      "Keep your todos, notes and links safe with Google Drive backup. Access your backed-up data when you switch devices.",
    image: require("@/assets/onboarding/05_google_drive_sync_illustration.png"),
    imageLabel: "Google Drive sync illustration",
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
