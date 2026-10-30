import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Tabs } from "expo-router/js-tabs";
import { APP_COLORS } from "@/constants/app";

const TAB_ICON_SIZE = 22;

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: APP_COLORS.primary,
        tabBarInactiveTintColor: APP_COLORS.textSecondary,
        tabBarLabelStyle: {
          fontFamily: "Inter_500Medium",
          fontSize: 12,
        },
        tabBarStyle: {
          height: 64,
          paddingTop: 6,
          paddingBottom: 6,
          backgroundColor: APP_COLORS.surface,
          borderTopColor: APP_COLORS.border,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Home",
          tabBarAccessibilityLabel: "Home tab",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons
              name="home-variant-outline"
              size={TAB_ICON_SIZE}
              color={typeof color === "string" ? color : APP_COLORS.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="todos"
        options={{
          title: "Todos",
          tabBarAccessibilityLabel: "Todos tab",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons
              name="checkbox-marked-outline"
              size={TAB_ICON_SIZE}
              color={typeof color === "string" ? color : APP_COLORS.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="notes"
        options={{
          title: "Notes",
          tabBarAccessibilityLabel: "Notes tab",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons
              name="note-multiple-outline"
              size={TAB_ICON_SIZE}
              color={typeof color === "string" ? color : APP_COLORS.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="links"
        options={{
          title: "Links",
          tabBarAccessibilityLabel: "Links tab",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons
              name="link-variant"
              size={TAB_ICON_SIZE}
              color={typeof color === "string" ? color : APP_COLORS.primary}
            />
          ),
        }}
      />
    </Tabs>
  );
}
