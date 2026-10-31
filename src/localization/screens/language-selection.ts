import type { LanguagePreference } from "@/settings/app-settings";

const copy = {
  en: {
    title: "Choose your language",
    subtitle: "You can change this anytime in App Settings.",
    continue: "Continue",
    saveError: "Your language choice could not be saved. Please try again.",
    languages: { en: "English", ta: "தமிழ்", hi: "हिन्दी" },
  },
  ta: {
    title: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்",
    subtitle: "இதை எப்போது வேண்டுமானாலும் செயலி அமைப்புகளில் மாற்றலாம்.",
    continue: "தொடரவும்",
    saveError: "மொழித் தேர்வைச் சேமிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
    languages: { en: "English", ta: "தமிழ்", hi: "हिन्दी" },
  },
  hi: {
    title: "अपनी भाषा चुनें",
    subtitle: "आप इसे कभी भी ऐप सेटिंग्स में बदल सकते हैं।",
    continue: "जारी रखें",
    saveError: "भाषा सहेजी नहीं जा सकी। कृपया फिर से प्रयास करें।",
    languages: { en: "English", ta: "தமிழ்", hi: "हिन्दी" },
  },
} as const;

export function getLanguageSelectionCopy(language: LanguagePreference) {
  return copy[language];
}
