import type { LanguagePreference } from "@/settings/app-settings";

const copy = {
  en: {
    title: "App Settings", subtitle: "Customize how MyHub looks and behaves.",
    theme: "Theme", themeDescription: "Choose system, light, or dark appearance",
    defaultView: "Default View", defaultViewDescription: "Tab shown when MyHub opens",
    showCompleted: "Show Completed Todos", showCompletedDescription: "Include completed items in the All list",
    regional: "Regional preferences", dateFormat: "Date Format", dateFormatDescription: "Format dates shown in the app",
    language: "Language", languageDescription: "Choose the app language", system: "System", light: "Light", dark: "Dark",
    systemDefault: "System default", dashboard: "Dashboard", todos: "Todos", notes: "Notes", links: "Links",
    english: "English", tamil: "Tamil", hindi: "Hindi", saveError: "Your preference could not be saved.", back: "Back",
  },
  ta: {
    title: "செயலி அமைப்புகள்", subtitle: "MyHub தோற்றத்தையும் செயல்பாட்டையும் மாற்றவும்.",
    theme: "தீம்", themeDescription: "கணினி, ஒளி அல்லது இருள் தோற்றத்தைத் தேர்ந்தெடுக்கவும்",
    defaultView: "இயல்புநிலை திரை", defaultViewDescription: "MyHub திறக்கும்போது காட்டப்படும் தாவல்",
    showCompleted: "முடித்த பணிகளைக் காட்டு", showCompletedDescription: "அனைத்து பட்டியலிலும் முடித்த பணிகளைக் காட்டு",
    regional: "மொழி மற்றும் பிராந்திய அமைப்புகள்", dateFormat: "தேதி வடிவம்", dateFormatDescription: "செயலியில் தேதிகள் காட்டப்படும் முறை",
    language: "மொழி", languageDescription: "செயலி மொழியைத் தேர்ந்தெடுக்கவும்", system: "கணினி", light: "ஒளி", dark: "இருள்",
    systemDefault: "கணினி இயல்புநிலை", dashboard: "முகப்பு", todos: "பணிகள்", notes: "குறிப்புகள்", links: "இணைப்புகள்",
    english: "ஆங்கிலம்", tamil: "தமிழ்", hindi: "இந்தி", saveError: "உங்கள் விருப்பத்தைச் சேமிக்க முடியவில்லை.", back: "பின்",
  },
  hi: {
    title: "ऐप सेटिंग्स", subtitle: "MyHub का रूप और व्यवहार अनुकूलित करें।",
    theme: "थीम", themeDescription: "सिस्टम, हल्का या गहरा रूप चुनें",
    defaultView: "डिफ़ॉल्ट दृश्य", defaultViewDescription: "MyHub खुलने पर दिखने वाला टैब",
    showCompleted: "पूरे किए गए कार्य दिखाएँ", showCompletedDescription: "सभी सूची में पूरे किए गए कार्य शामिल करें",
    regional: "क्षेत्रीय प्राथमिकताएँ", dateFormat: "दिनांक प्रारूप", dateFormatDescription: "ऐप में दिनांक दिखाने का तरीका",
    language: "भाषा", languageDescription: "ऐप की भाषा चुनें", system: "सिस्टम", light: "हल्का", dark: "गहरा",
    systemDefault: "सिस्टम डिफ़ॉल्ट", dashboard: "डैशबोर्ड", todos: "कार्य", notes: "नोट्स", links: "लिंक",
    english: "अंग्रेज़ी", tamil: "तमिल", hindi: "हिंदी", saveError: "आपकी प्राथमिकता सहेजी नहीं जा सकी।", back: "वापस",
  },
} as const;

export function getAppSettingsCopy(language: LanguagePreference) {
  return copy[language];
}
