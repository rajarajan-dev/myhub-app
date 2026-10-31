import { ONBOARDING_ACTIONS, STORAGE_KEYS } from "../../../constants/app";
import type { OnboardingStorage } from "../onboarding.logic";
import {
  clampSlideIndex,
  getPrimaryActionLabel,
  getConfiguredStartRoute,
  getSlideIndexFromOffset,
  hasCompletedOnboarding,
  persistOnboardingCompletion,
} from "../onboarding.logic";

function createStorage(initialValue: string | null = null) {
  let storedValue = initialValue;
  const storage: jest.Mocked<OnboardingStorage> = {
    getItem: jest.fn(async (_key: string) => storedValue),
    setItem: jest.fn(async (_key, value) => {
      storedValue = value;
    }),
  };

  return { storage, getStoredValue: () => storedValue };
}

describe("onboarding persistence", () => {
  it("routes to the saved default view after onboarding", async () => {
    const { storage } = createStorage(JSON.stringify({ defaultView: "notes" }));
    await expect(getConfiguredStartRoute(storage)).resolves.toBe("/notes");
  });

  it("reports onboarding as complete when the saved value is true", async () => {
    const { storage } = createStorage("true");

    await expect(hasCompletedOnboarding(storage)).resolves.toBe(true);
    expect(storage.getItem).toHaveBeenCalledWith(
      STORAGE_KEYS.onboardingComplete,
    );
  });

  it.each([null, "false", "yes"]) (
    "reports onboarding as incomplete for saved value %s",
    async (value) => {
      const { storage } = createStorage(value);

      await expect(hasCompletedOnboarding(storage)).resolves.toBe(false);
    },
  );

  it("treats storage read failures as incomplete onboarding", async () => {
    const { storage } = createStorage();
    storage.getItem.mockRejectedValue(new Error("storage unavailable"));

    await expect(hasCompletedOnboarding(storage)).resolves.toBe(false);
  });

  it("persists completion using the onboarding storage key", async () => {
    const { storage, getStoredValue } = createStorage();

    await persistOnboardingCompletion(storage);

    expect(storage.setItem).toHaveBeenCalledWith(
      STORAGE_KEYS.onboardingComplete,
      "true",
    );
    expect(getStoredValue()).toBe("true");
  });

  it("does not block onboarding completion if storage writes fail", async () => {
    const { storage } = createStorage();
    storage.setItem.mockRejectedValue(new Error("storage unavailable"));

    await expect(persistOnboardingCompletion(storage)).resolves.toBeUndefined();
  });
});

describe("onboarding slide navigation", () => {
  it("clamps slide indexes to the available range", () => {
    expect(clampSlideIndex(-1, 5)).toBe(0);
    expect(clampSlideIndex(2, 5)).toBe(2);
    expect(clampSlideIndex(5, 5)).toBe(4);
  });

  it("returns the first slide for invalid indexes or an empty slide set", () => {
    expect(clampSlideIndex(Number.NaN, 5)).toBe(0);
    expect(clampSlideIndex(1, 0)).toBe(0);
  });

  it("maps horizontal scroll offsets to bounded slide indexes", () => {
    expect(getSlideIndexFromOffset(0, 390, 5)).toBe(0);
    expect(getSlideIndexFromOffset(390, 390, 5)).toBe(1);
    expect(getSlideIndexFromOffset(390 * 2.6, 390, 5)).toBe(3);
    expect(getSlideIndexFromOffset(390 * 9, 390, 5)).toBe(4);
  });

  it("safely returns the first slide when the page width is invalid", () => {
    expect(getSlideIndexFromOffset(100, 0, 5)).toBe(0);
    expect(getSlideIndexFromOffset(100, Number.NaN, 5)).toBe(0);
  });

  it("shows Next until the last slide, then Get Started", () => {
    expect(getPrimaryActionLabel(0, 5, false)).toBe(ONBOARDING_ACTIONS.next);
    expect(getPrimaryActionLabel(3, 5, false)).toBe(ONBOARDING_ACTIONS.next);
    expect(getPrimaryActionLabel(4, 5, false)).toBe(
      ONBOARDING_ACTIONS.getStarted,
    );
  });

  it("shows a progress label while onboarding is being saved", () => {
    expect(getPrimaryActionLabel(4, 5, true)).toBe(
      ONBOARDING_ACTIONS.pleaseWait,
    );
  });
});
