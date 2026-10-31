import { STORAGE_KEYS } from "@/constants/app";
import { DEFAULT_VIEW_ROUTES, parseAppSettings } from "@/settings/app-settings";

export type StartupRoute = "/language" | "/onboarding" | (typeof DEFAULT_VIEW_ROUTES)[keyof typeof DEFAULT_VIEW_ROUTES];

export interface StartupStorage {
  getItem(key: string): Promise<string | null>;
}

export async function getStartupRoute(storage: StartupStorage): Promise<StartupRoute> {
  try {
    if ((await storage.getItem(STORAGE_KEYS.onboardingComplete)) === "true") {
      const settings = parseAppSettings(await storage.getItem(STORAGE_KEYS.appSettings));
      return DEFAULT_VIEW_ROUTES[settings.defaultView];
    }

    return (await storage.getItem(STORAGE_KEYS.languageSelected)) === "true"
      ? "/onboarding"
      : "/language";
  } catch {
    return "/language";
  }
}
