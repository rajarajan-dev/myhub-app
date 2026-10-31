import { getLanguageSelectionCopy } from "../language-selection";

describe("language selection copy", () => {
  it.each([
    ["en", "Choose your language", "Continue"],
    ["ta", "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்", "தொடரவும்"],
    ["hi", "अपनी भाषा चुनें", "जारी रखें"],
  ] as const)("provides translated text for %s", (language, title, action) => {
    const copy = getLanguageSelectionCopy(language);
    expect(copy.title).toBe(title);
    expect(copy.continue).toBe(action);
    expect(copy.languages).toEqual({ en: "English", ta: "தமிழ்", hi: "हिन्दी" });
  });
});
