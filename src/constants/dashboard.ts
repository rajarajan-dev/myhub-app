import { APP_COLORS } from "@/constants/app";

export type DashboardRoute = "/(tabs)/todos" | "/(tabs)/notes" | "/(tabs)/links";

export const DASHBOARD_FEATURES = [
  {
    type: "todo",
    color: APP_COLORS.todos,
    background: APP_COLORS.primaryLight,
    icon: "checkbox-marked-outline",
    route: "/(tabs)/todos",
  },
  {
    type: "note",
    color: APP_COLORS.notes,
    background: APP_COLORS.notesLight,
    icon: "note-text-outline",
    route: "/(tabs)/notes",
  },
  {
    type: "link",
    color: APP_COLORS.links,
    background: APP_COLORS.linksLight,
    icon: "link-variant",
    route: "/(tabs)/links",
  },
] as const satisfies readonly {
  type: "todo" | "note" | "link";
  color: string;
  background: string;
  icon: string;
  route: DashboardRoute;
}[];
