import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Tabs } from "expo-router/js-tabs";
import { APP_COLORS } from "@/constants/app";
import { useTheme } from "react-native-paper";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { getTabsCopy } from "@/localization/screens/tabs";

const TAB_ICON_SIZE = 22;

export default function TabLayout() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getTabsCopy(settings.language);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarLabelStyle: {
          fontFamily: "Inter_500Medium",
          fontSize: 12,
        },
        tabBarStyle: {
          height: 64,
          paddingTop: 6,
          paddingBottom: 6,
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outline,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: copy.home,
          tabBarAccessibilityLabel: copy.home,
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
          title: copy.todos,
          tabBarAccessibilityLabel: copy.todos,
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
          title: copy.notes,
          tabBarAccessibilityLabel: copy.notes,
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
          title: copy.links,
          tabBarAccessibilityLabel: copy.links,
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
