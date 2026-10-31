import type { LanguagePreference } from "@/settings/app-settings";

const copy = {
  en: { home: "Home", todos: "Todos", notes: "Notes", links: "Links" },
  ta: { home: "முகப்பு", todos: "பணிகள்", notes: "குறிப்புகள்", links: "இணைப்புகள்" },
  hi: { home: "होम", todos: "कार्य", notes: "नोट्स", links: "लिंक" },
} as const;

export function getTabsCopy(language: LanguagePreference) { return copy[language]; }
