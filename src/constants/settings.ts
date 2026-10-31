export type SettingsSectionId =
  | "google-drive"
  | "manage-data"
  | "app-settings"
  | "help-feedback"
  | "about";

export type SettingsSection = {
  id: SettingsSectionId;
  title: string;
  description: string;
  icon: string;
};

export const DEVELOPER_CONTACT = {
  name: "Rajarajan",
  email: "rajarajan.abathsagayam@gmail.com",
} as const;

export const SETTINGS_COPY = {
  title: "Settings",
  subtitle: "Manage your MyHub preferences and data.",
  notConnected: "Not connected",
  nextStepTitle: "Settings section",
  nextStepDescription:
    "This section will be implemented in a separate step. Its options are not available yet.",
  dismiss: "Got it",
} as const;

export const SETTINGS_SECTIONS: readonly SettingsSection[] = [
  {
    id: "google-drive",
    title: "Google Drive Sync",
    description: "Back up and restore your data",
    icon: "google-drive",
  },
  {
    id: "manage-data",
    title: "Manage Data",
    description: "Export or import a backup",
    icon: "database-outline",
  },
  {
    id: "app-settings",
    title: "App Settings",
    description: "Theme, default view, and more",
    icon: "cog-outline",
  },
  {
    id: "help-feedback",
    title: "Help & Feedback",
    description: "Get help with MyHub",
    icon: "help-circle-outline",
  },
  {
    id: "about",
    title: "About",
    description: "App version and information",
    icon: "information-outline",
  },
];
