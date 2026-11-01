export const GROUP_COLOR_OPTIONS = [
  "#2563EB",
  "#F59E0B",
  "#10B981",
  "#8B5CF6",
  "#EC4899",
  "#F97316",
  "#06B6D4",
  "#EF4444",
] as const;

export type GroupColor = (typeof GROUP_COLOR_OPTIONS)[number];
export const DEFAULT_GROUP_COLOR: GroupColor = GROUP_COLOR_OPTIONS[0];

export function isGroupColor(value: unknown): value is GroupColor {
  return typeof value === "string" && GROUP_COLOR_OPTIONS.some((color) => color === value);
}

export function getGroupColorTextColor(color: GroupColor): "#FFFFFF" | "#0F172A" {
  return color === "#2563EB" || color === "#8B5CF6" || color === "#EF4444"
    ? "#FFFFFF"
    : "#0F172A";
}
