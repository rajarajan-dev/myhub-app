import { APP_COLORS } from "@/constants/app";

export const DASHBOARD_COPY = {
  eyebrow: "Your daily workspace",
  title: "Welcome to MyHub 👋",
  description: "Your tasks, notes and useful links will live here.",
} as const;

export const DASHBOARD_SUMMARY = [
  {
    count: "0",
    label: "Todos",
    color: APP_COLORS.todos,
    background: APP_COLORS.primaryLight,
  },
  {
    count: "0",
    label: "Notes",
    color: APP_COLORS.notes,
    background: APP_COLORS.notesLight,
  },
  {
    count: "0",
    label: "Links",
    color: APP_COLORS.links,
    background: APP_COLORS.linksLight,
  },
] as const;
