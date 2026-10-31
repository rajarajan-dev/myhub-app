import { STORAGE_KEYS } from "@/constants/app";
import { getStartupRoute, type StartupStorage } from "../startup.logic";

function createStorage(values: Record<string, string> = {}): StartupStorage {
  return {
    getItem: jest.fn(async (key: string) => values[key] ?? null),
  };
}

describe("startup route selection", () => {
  it("shows language selection before onboarding on a fresh install", async () => {
    await expect(getStartupRoute(createStorage())).resolves.toBe("/language");
  });

  it("continues to onboarding after the language has been selected", async () => {
    const storage = createStorage({ [STORAGE_KEYS.languageSelected]: "true" });
    await expect(getStartupRoute(storage)).resolves.toBe("/onboarding");
  });

  it("sends completed users to their configured default view", async () => {
    const storage = createStorage({
      [STORAGE_KEYS.onboardingComplete]: "true",
      [STORAGE_KEYS.appSettings]: JSON.stringify({ defaultView: "links" }),
    });
    await expect(getStartupRoute(storage)).resolves.toBe("/links");
  });

  it("does not show language selection to existing completed users without the marker", async () => {
    const storage = createStorage({ [STORAGE_KEYS.onboardingComplete]: "true" });
    await expect(getStartupRoute(storage)).resolves.toBe("/dashboard");
  });

  it("safely falls back to language selection when storage fails", async () => {
    const storage: StartupStorage = {
      getItem: jest.fn().mockRejectedValue(new Error("storage unavailable")),
    };
    await expect(getStartupRoute(storage)).resolves.toBe("/language");
  });
});
