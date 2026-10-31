import { STORAGE_KEYS } from "../../constants/app";
import { DEFAULT_VIEW_ROUTES, parseAppSettings } from "@/settings/app-settings";
import { getOnboardingCopy } from "@/localization/screens/onboarding";

export interface OnboardingStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export async function hasCompletedOnboarding(
  storage: OnboardingStorage,
): Promise<boolean> {
  try {
    return (await storage.getItem(STORAGE_KEYS.onboardingComplete)) === "true";
  } catch {
    return false;
  }
}

export async function persistOnboardingCompletion(
  storage: OnboardingStorage,
): Promise<void> {
  try {
    await storage.setItem(STORAGE_KEYS.onboardingComplete, "true");
  } catch {
    // Onboarding should still finish if local persistence is unavailable.
  }
}

export async function getConfiguredStartRoute(
  storage: Pick<OnboardingStorage, "getItem">,
): Promise<(typeof DEFAULT_VIEW_ROUTES)[keyof typeof DEFAULT_VIEW_ROUTES]> {
  try {
    const value = await storage.getItem(STORAGE_KEYS.appSettings);
    return DEFAULT_VIEW_ROUTES[parseAppSettings(value).defaultView];
  } catch {
    return DEFAULT_VIEW_ROUTES.dashboard;
  }
}

export function clampSlideIndex(index: number, slideCount: number): number {
  if (!Number.isFinite(index) || slideCount <= 0) return 0;
  return Math.max(0, Math.min(Math.trunc(index), slideCount - 1));
}

export function getSlideIndexFromOffset(
  offset: number,
  pageWidth: number,
  slideCount: number,
): number {
  if (!Number.isFinite(offset) || !Number.isFinite(pageWidth) || pageWidth <= 0) {
    return 0;
  }

  return clampSlideIndex(Math.round(offset / pageWidth), slideCount);
}

export function getPrimaryActionLabel(
  slideIndex: number,
  slideCount: number,
  isFinishing: boolean,
  language: "en" | "ta" | "hi" = "en",
): string {
  const copy = getOnboardingCopy(language);
  if (isFinishing) return copy.pleaseWait;
  return slideIndex >= slideCount - 1
    ? copy.getStarted
    : copy.next;
}
