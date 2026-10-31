import type { LanguagePreference } from "@/settings/app-settings";

const copy = {
  en: { title: "About", description: "Organize your todos, notes and useful links in one place.", version: "Version", availableOn: "Available on", platforms: "iOS and Android", developer: "Developer", email: "Email", privacy: "Privacy Policy", back: "Back", unavailable: "Unavailable" },
  ta: { title: "பற்றி", description: "உங்கள் பணிகள், குறிப்புகள் மற்றும் பயனுள்ள இணைப்புகளை ஒரே இடத்தில் ஒழுங்குபடுத்துங்கள்.", version: "பதிப்பு", availableOn: "கிடைக்கும் தளங்கள்", platforms: "iOS மற்றும் Android", developer: "உருவாக்குநர்", email: "மின்னஞ்சல்", privacy: "தனியுரிமைக் கொள்கை", back: "பின்", unavailable: "கிடைக்கவில்லை" },
  hi: { title: "ऐप के बारे में", description: "अपने कार्य, नोट्स और उपयोगी लिंक एक ही जगह व्यवस्थित करें।", version: "संस्करण", availableOn: "उपलब्ध प्लेटफ़ॉर्म", platforms: "iOS और Android", developer: "डेवलपर", email: "ईमेल", privacy: "गोपनीयता नीति", back: "वापस", unavailable: "उपलब्ध नहीं" },
} as const;

export function getAboutCopy(language: LanguagePreference) { return copy[language]; }
