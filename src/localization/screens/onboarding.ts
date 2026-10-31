import type { LanguagePreference } from "@/settings/app-settings";

const copy = {
  en: {
    back: "Back", next: "Next", skip: "Skip", getStarted: "Get Started", pleaseWait: "Please wait…", goToSlide: "Go to slide {number}", screenReaderLabel: "MyHub onboarding slides",
    slides: [
      ["Everything in one place", "Organize your tasks, notes and useful links in one simple place. Keep everything accessible and organized.", "MyHub logo"],
      ["Stay on Top of Your Tasks", "Create todos, set due dates, add priorities and track your progress. Never miss an important task.", "Todo list and calendar illustration"],
      ["Capture Your Thoughts", "Write and organize your notes, ideas, plans and important information. Keep your thoughts in one place.", "Notes and pencil illustration"],
      ["Save Useful Links", "Save important websites, articles and resources. Access your favourite links whenever you need them.", "Saved links illustration"],
      ["Sync and Backup with Google Drive", "Keep your todos, notes and links safe with Google Drive backup. Access your backed-up data when you switch devices.", "Google Drive sync illustration"],
    ],
  },
  ta: {
    back: "பின்", next: "அடுத்து", skip: "தவிர்", getStarted: "தொடங்குங்கள்", pleaseWait: "காத்திருக்கவும்…", goToSlide: "{number}வது திரைக்குச் செல்க", screenReaderLabel: "MyHub அறிமுகத் திரைகள்",
    slides: [
      ["அனைத்தும் ஒரே இடத்தில்", "உங்கள் பணிகள், குறிப்புகள் மற்றும் பயனுள்ள இணைப்புகளை ஒரே இடத்தில் ஒழுங்குபடுத்துங்கள். அனைத்தையும் எளிதில் அணுகுங்கள்.", "MyHub லோகோ"],
      ["உங்கள் பணிகளைச் சிறப்பாக நிர்வகிக்கவும்", "பணிகளை உருவாக்கி, கடைசி தேதிகளையும் முன்னுரிமைகளையும் அமைத்து, முன்னேற்றத்தைக் கண்காணிக்கவும்.", "பணிப் பட்டியல் மற்றும் நாட்காட்டி விளக்கம்"],
      ["உங்கள் எண்ணங்களைப் பதிவு செய்யுங்கள்", "குறிப்புகள், யோசனைகள், திட்டங்கள் மற்றும் முக்கிய தகவல்களை எழுதிப் ஒழுங்குபடுத்துங்கள்.", "குறிப்புகள் மற்றும் பேனா விளக்கம்"],
      ["பயனுள்ள இணைப்புகளைச் சேமிக்கவும்", "முக்கிய இணையதளங்கள், கட்டுரைகள் மற்றும் ஆதாரங்களைச் சேமித்து தேவைப்படும் போது அணுகவும்.", "சேமித்த இணைப்புகள் விளக்கம்"],
      ["Google Drive-இல் ஒத்திசைத்து காப்புப்பிரதி எடுக்கவும்", "சாதனத்தை மாற்றும்போதும் உங்கள் பணிகள், குறிப்புகள் மற்றும் இணைப்புகளை காப்புப்பிரதியிலிருந்து அணுகலாம்.", "Google Drive ஒத்திசைவு விளக்கம்"],
    ],
  },
  hi: {
    back: "वापस", next: "आगे", skip: "छोड़ें", getStarted: "शुरू करें", pleaseWait: "कृपया प्रतीक्षा करें…", goToSlide: "स्लाइड {number} पर जाएँ", screenReaderLabel: "MyHub परिचय स्लाइड",
    slides: [
      ["सब कुछ एक ही जगह", "अपने कार्य, नोट्स और उपयोगी लिंक एक सरल जगह पर व्यवस्थित रखें। हर चीज़ आसानी से पाएँ।", "MyHub लोगो"],
      ["अपने कार्यों पर नज़र रखें", "कार्य बनाएँ, नियत तारीख और प्राथमिकता तय करें, और अपनी प्रगति देखें।", "कार्य सूची और कैलेंडर चित्र"],
      ["अपने विचार लिखें", "अपने नोट्स, विचार, योजनाएँ और ज़रूरी जानकारी लिखें और व्यवस्थित रखें।", "नोट्स और पेंसिल चित्र"],
      ["उपयोगी लिंक सहेजें", "महत्वपूर्ण वेबसाइट, लेख और संसाधन सहेजें और ज़रूरत पड़ने पर पाएँ।", "सहेजे गए लिंक का चित्र"],
      ["Google Drive के साथ सिंक और बैकअप", "डिवाइस बदलने पर भी अपने कार्य, नोट्स और लिंक का बैकअप पाएँ।", "Google Drive सिंक चित्र"],
    ],
  },
} as const;

export function getOnboardingCopy(language: LanguagePreference) { return copy[language]; }
