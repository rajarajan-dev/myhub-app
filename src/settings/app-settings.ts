export type ThemePreference = "system" | "light" | "dark";
export type DefaultView = "dashboard" | "todos" | "notes" | "links";
export type DateFormatPreference = "system" | "dd-mm-yyyy" | "mm-dd-yyyy" | "yyyy-mm-dd";
export type LanguagePreference = "en" | "ta" | "hi";

export type AppSettings = {
  theme: ThemePreference;
  defaultView: DefaultView;
  showCompletedTodos: boolean;
  dateFormat: DateFormatPreference;
  language: LanguagePreference;
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: "system",
  defaultView: "dashboard",
  showCompletedTodos: true,
  dateFormat: "system",
  language: "en",
};

const VALID_THEMES: readonly ThemePreference[] = ["system", "light", "dark"];
const VALID_VIEWS: readonly DefaultView[] = ["dashboard", "todos", "notes", "links"];
const VALID_DATE_FORMATS: readonly DateFormatPreference[] = [
  "system",
  "dd-mm-yyyy",
  "mm-dd-yyyy",
  "yyyy-mm-dd",
];
const VALID_LANGUAGES: readonly LanguagePreference[] = ["en", "ta", "hi"];

export function parseAppSettings(value: string | null): AppSettings {
  if (!value) return { ...DEFAULT_APP_SETTINGS };
  try {
    const parsed = JSON.parse(value) as Partial<AppSettings>;
    return {
      theme: VALID_THEMES.includes(parsed.theme as ThemePreference)
        ? (parsed.theme as ThemePreference)
        : DEFAULT_APP_SETTINGS.theme,
      defaultView: VALID_VIEWS.includes(parsed.defaultView as DefaultView)
        ? (parsed.defaultView as DefaultView)
        : DEFAULT_APP_SETTINGS.defaultView,
      showCompletedTodos:
        typeof parsed.showCompletedTodos === "boolean"
          ? parsed.showCompletedTodos
          : DEFAULT_APP_SETTINGS.showCompletedTodos,
      dateFormat: VALID_DATE_FORMATS.includes(parsed.dateFormat as DateFormatPreference)
        ? (parsed.dateFormat as DateFormatPreference)
        : DEFAULT_APP_SETTINGS.dateFormat,
      language: VALID_LANGUAGES.includes(parsed.language as LanguagePreference)
        ? (parsed.language as LanguagePreference)
        : DEFAULT_APP_SETTINGS.language,
    };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export function formatAppDate(
  value: string,
  format: DateFormatPreference,
  language: LanguagePreference = "en",
): string {
  const [year, month, day] = value.slice(0, 10).split("-");
  if (!year || !month || !day) return value;
  if (format === "dd-mm-yyyy") return `${day}/${month}/${year}`;
  if (format === "mm-dd-yyyy") return `${month}/${day}/${year}`;
  if (format === "yyyy-mm-dd") return `${year}-${month}-${day}`;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  const locales: Record<LanguagePreference, string> = { en: "en-US", ta: "ta-IN", hi: "hi-IN" };
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(locales[language], { month: "short", day: "numeric", year: "numeric" });
}

export const DEFAULT_VIEW_ROUTES: Record<DefaultView, "/dashboard" | "/todos" | "/notes" | "/links"> = {
  dashboard: "/dashboard",
  todos: "/todos",
  notes: "/notes",
  links: "/links",
};
