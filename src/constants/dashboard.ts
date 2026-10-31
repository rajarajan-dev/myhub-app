import { APP_COLORS } from "@/constants/app";

export type DashboardRoute = "/(tabs)/todos" | "/(tabs)/notes" | "/(tabs)/links";

export const DASHBOARD_COPY = {
  title: "Your daily workspace",
  welcome: "Welcome to MyHub 👋",
  driveTitle: "Google Drive backup",
  driveDescription: "Your data is saved on this device.",
  driveStatus: "Not connected",
  recentTitle: "Recent Items",
  seeAll: "See all",
  seeLess: "See less",
} as const;

export const DASHBOARD_FEATURES = [
  {
    type: "todo",
    label: "Todos",
    color: APP_COLORS.todos,
    background: APP_COLORS.primaryLight,
    icon: "checkbox-marked-outline",
    route: "/(tabs)/todos",
  },
  {
    type: "note",
    label: "Notes",
    color: APP_COLORS.notes,
    background: APP_COLORS.notesLight,
    icon: "note-text-outline",
    route: "/(tabs)/notes",
  },
  {
    type: "link",
    label: "Links",
    color: APP_COLORS.links,
    background: APP_COLORS.linksLight,
    icon: "link-variant",
    route: "/(tabs)/links",
  },
] as const satisfies readonly {
  type: "todo" | "note" | "link";
  label: string;
  color: string;
  background: string;
  icon: string;
  route: DashboardRoute;
}[];
