import type MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { APP_COLORS } from "@/constants/app";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

type PlaceholderItem = {
  title: string;
  detail: string;
  icon: IconName;
};

type FeaturePlaceholder = {
  title: string;
  description: string;
  accentColor: string;
  accentBackground: string;
  items: readonly PlaceholderItem[];
};

export const FEATURE_PLACEHOLDERS = {
  todos: {
    title: "Todos",
    description: "Your tasks, priorities and due dates will appear here.",
    accentColor: APP_COLORS.todos,
    accentBackground: APP_COLORS.primaryLight,
    items: [
      { title: "Buy birthday gift", detail: "Today · 6:00 PM", icon: "gift-outline" },
      { title: "Plan weekend trip", detail: "Tomorrow · 9:00 AM", icon: "calendar-outline" },
      { title: "Call insurance agent", detail: "Tomorrow", icon: "phone-outline" },
    ],
  },
  notes: {
    title: "Notes",
    description: "Ideas, plans and important information in one place.",
    accentColor: APP_COLORS.notes,
    accentBackground: APP_COLORS.notesLight,
    items: [
      { title: "Project ideas", detail: "Some cool ideas for the next app version…", icon: "lightbulb-outline" },
      { title: "Grocery list", detail: "Milk, eggs, bread, fruits…", icon: "cart-outline" },
      { title: "Learning Notes", detail: "React Native useful commands…", icon: "book-outline" },
    ],
  },
  links: {
    title: "Links",
    description: "Useful websites and resources you’ve saved.",
    accentColor: APP_COLORS.links,
    accentBackground: APP_COLORS.linksLight,
    items: [
      { title: "React Native Docs", detail: "https://reactnative.dev", icon: "link-variant" },
      { title: "Figma", detail: "https://www.figma.com", icon: "palette-outline" },
      { title: "ChatGPT", detail: "https://chat.openai.com", icon: "robot-outline" },
    ],
  },
} as const satisfies Record<string, FeaturePlaceholder>;

export type FeaturePlaceholderConfig = FeaturePlaceholder;
