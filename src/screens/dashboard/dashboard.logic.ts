import type { LinkRecord, Note, Todo } from "@/data";
import { DASHBOARD_COPY, DASHBOARD_FEATURES } from "@/constants/dashboard";
import type { DashboardRoute } from "@/constants/dashboard";
import { formatAppDate, type DateFormatPreference } from "@/settings/app-settings";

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
  color: string;
  background: string;
  icon: string;
  route: DashboardRoute;
};

const featureByType = Object.fromEntries(
  DASHBOARD_FEATURES.map((feature) => [feature.type, feature]),
) as Record<(typeof DASHBOARD_FEATURES)[number]["type"], (typeof DASHBOARD_FEATURES)[number]>;

export function getWelcomeMessage(displayName?: string | null): string {
  const name = displayName?.trim();
  return name ? `Welcome, ${name} 👋` : DASHBOARD_COPY.welcome;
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

function todoSubtitle(todo: Todo, dateFormat: DateFormatPreference): string {
  if (!todo.dueDate) return todo.description ? truncate(todo.description) : "Todo";
  const [year, month, day] = todo.dueDate.split("-").map(Number);
  const dueDate = new Date(year, month - 1, day);
  const today = new Date();
  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const difference = Math.round((dueDate.getTime() - todayDate.getTime()) / 86_400_000);
  const dateLabel = difference === 0
    ? "Today"
    : difference === 1
      ? "Tomorrow"
      : formatAppDate(todo.dueDate, dateFormat);
  if (!todo.dueTime) return dateLabel;
  const [hours, minutes] = todo.dueTime.split(":").map(Number);
  const timeLabel = new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${dateLabel} · ${timeLabel}`;
}

export function createRecentItems(
  records: DashboardRecords,
  dateFormat: DateFormatPreference = "system",
): DashboardRecentItem[] {
  const todos = records.todos.map((todo) => ({
    id: todo.id,
    type: "todo" as const,
    title: todo.title,
    subtitle: todoSubtitle(todo, dateFormat),
    updatedAt: todo.updatedAt,
  }));
  const notes = records.notes.map((note) => ({
    id: note.id,
    type: "note" as const,
    title: note.title,
    subtitle: truncate(note.content) || "Note",
    updatedAt: note.updatedAt,
  }));
  const links = records.links.map((link) => ({
    id: link.id,
    type: "link" as const,
    title: link.title,
    subtitle: link.url,
    updatedAt: link.updatedAt,
  }));

  return [...todos, ...notes, ...links]
    .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
    .map((item) => ({ ...item, ...featureByType[item.type] }));
}

export function formatUpdatedAt(value: string, now = new Date()): string {
  const updatedAt = new Date(value);
  const ageMinutes = Math.max(0, Math.floor((now.getTime() - updatedAt.getTime()) / 60_000));
  if (ageMinutes < 1) return "Just now";
  if (ageMinutes < 60) return `${ageMinutes} min ago`;
  const ageHours = Math.floor(ageMinutes / 60);
  if (ageHours < 24) return `${ageHours} hr ago`;
  const ageDays = Math.floor(ageHours / 24);
  return `${ageDays} day${ageDays === 1 ? "" : "s"} ago`;
}
