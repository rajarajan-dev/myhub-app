export type SettingsSectionId =
  | "google-drive"
  | "manage-data"
  | "app-settings"
  | "help-feedback"
  | "about";

export type SettingsSection = {
  id: SettingsSectionId;
  icon: string;
};

export const DEVELOPER_CONTACT = {
  name: "Rajarajan",
  email: "rajarajan.abathsagayam@gmail.com",
} as const;

export const SETTINGS_SECTIONS: readonly SettingsSection[] = [
  {
    id: "google-drive",
    icon: "google-drive",
  },
  {
    id: "manage-data",
    icon: "database-outline",
  },
  {
    id: "app-settings",
    icon: "cog-outline",
  },
  {
    id: "help-feedback",
    icon: "help-circle-outline",
  },
  {
    id: "about",
    icon: "information-outline",
  },
];
