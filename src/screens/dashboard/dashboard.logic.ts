import type { LinkRecord, Note, Todo } from "@/data";
import { DASHBOARD_FEATURES } from "@/constants/dashboard";
import type { DashboardRoute } from "@/constants/dashboard";
import { formatAppDate, type DateFormatPreference } from "@/settings/app-settings";
import { getDashboardCopy } from "@/localization/screens/dashboard";

export type DashboardRecords = {
  todos: readonly Todo[];
  notes: readonly Note[];
  links: readonly LinkRecord[];
};

export type DashboardCounts = Record<"todo" | "note" | "link", number>;

export type DashboardRecentItem = {
  id: string;
  type: "todo" | "note" | "link";
  title: string;
  subtitle: string;
  updatedAt: string;
  groupId: string | null;
  color: string;
  background: string;
  icon: string;
  route: DashboardRoute;
};

const featureByType = Object.fromEntries(
  DASHBOARD_FEATURES.map((feature) => [feature.type, feature]),
) as Record<(typeof DASHBOARD_FEATURES)[number]["type"], (typeof DASHBOARD_FEATURES)[number]>;

export function getWelcomeMessage(
  displayName?: string | null,
  copy = getDashboardCopy("en"),
): string {
  const name = displayName?.trim();
  return name ? copy.welcomeNamed.replace("{name}", name) : copy.welcome;
}

export type GoogleDriveProfile = { id: string; name: string | null; email: string };

export function parseGoogleDriveProfile(value: string | null): GoogleDriveProfile | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<GoogleDriveProfile>;
    if (typeof parsed.id !== "string" || typeof parsed.email !== "string") return null;
    return {
      id: parsed.id,
      email: parsed.email,
      name: typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : null,
    };
  } catch {
    return null;
  }
}

export function getDashboardCounts(records: DashboardRecords): DashboardCounts {
  return {
    todo: records.todos.length,
    note: records.notes.length,
    link: records.links.length,
  };
}

function truncate(value: string, maximumLength = 58): string {
  const normalized = value.trim().replace(/\s+/g, " ");
  if (normalized.length <= maximumLength) return normalized;
  return `${normalized.slice(0, maximumLength - 1).trimEnd()}…`;
}

function todoSubtitle(todo: Todo, dateFormat: DateFormatPreference, language: "en" | "ta" | "hi"): string {
  const copy = getDashboardCopy(language);
  if (!todo.dueDate) return todo.description ? truncate(todo.description) : copy.noDueDate;
  const [year, month, day] = todo.dueDate.split("-").map(Number);
  const dueDate = new Date(year, month - 1, day);
  const today = new Date();
  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const difference = Math.round((dueDate.getTime() - todayDate.getTime()) / 86_400_000);
  const dateLabel = difference === 0
    ? copy.today
    : difference === 1
      ? copy.tomorrow
      : formatAppDate(todo.dueDate, dateFormat, language);
  if (!todo.dueTime) return dateLabel;
  const [hours, minutes] = todo.dueTime.split(":").map(Number);
  const locales = { en: "en-US", ta: "ta-IN", hi: "hi-IN" };
  const timeLabel = new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(locales[language], {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${dateLabel} · ${timeLabel}`;
}

export function createRecentItems(
  records: DashboardRecords,
  dateFormat: DateFormatPreference = "system",
  language: "en" | "ta" | "hi" = "en",
): DashboardRecentItem[] {
  const todos = records.todos.map((todo) => ({
    id: todo.id,
    type: "todo" as const,
    title: todo.title,
    subtitle: todoSubtitle(todo, dateFormat, language),
    updatedAt: todo.updatedAt,
    groupId: todo.groupId,
  }));
  const notes = records.notes.map((note) => ({
    id: note.id,
    type: "note" as const,
    title: note.title,
    subtitle: truncate(note.content) || getDashboardCopy(language).emptyNote,
    updatedAt: note.updatedAt,
    groupId: note.groupId,
  }));
  const links = records.links.map((link) => ({
    id: link.id,
    type: "link" as const,
    title: link.title,
    subtitle: link.url,
    updatedAt: link.updatedAt,
    groupId: link.groupId,
  }));

  return [...todos, ...notes, ...links]
    .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
    .map((item) => ({ ...item, ...featureByType[item.type] }));
}

export function formatUpdatedAt(value: string, now = new Date(), language: "en" | "ta" | "hi" = "en"): string {
  const copy = getDashboardCopy(language);
  const updatedAt = new Date(value);
  const ageMinutes = Math.max(0, Math.floor((now.getTime() - updatedAt.getTime()) / 60_000));
  if (ageMinutes < 1) return copy.justNow;
  if (ageMinutes < 60) return copy.minuteAgo.replace("{count}", String(ageMinutes));
  const ageHours = Math.floor(ageMinutes / 60);
  if (ageHours < 24) return copy.hourAgo.replace("{count}", String(ageHours));
  const ageDays = Math.floor(ageHours / 24);
  return (ageDays === 1 ? copy.dayAgo : copy.daysAgo).replace("{count}", String(ageDays));
}
