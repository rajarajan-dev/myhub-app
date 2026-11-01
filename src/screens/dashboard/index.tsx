import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useCallback, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Button,
  Card,
  IconButton,
  Text,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS, DATA_METADATA_KEYS } from "@/constants/app";
import { DASHBOARD_FEATURES } from "@/constants/dashboard";
import { getDataLayer, type ItemGroup, type LinkRecord, type Note, type Todo } from "@/data";
import { GroupNameLabel } from "@/screens/shared/GroupNameLabel";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { getDashboardCopy } from "@/localization/screens/dashboard";
import {
  createRecentItems,
  formatUpdatedAt,
  getDashboardCounts,
  getWelcomeMessage,
  parseGoogleDriveProfile,
} from "./dashboard.logic";

type DashboardData = {
  todos: Todo[];
  notes: Note[];
  links: LinkRecord[];
  groups: ItemGroup[];
};

const EMPTY_DATA: DashboardData = { todos: [], notes: [], links: [], groups: [] };
const RECENT_ITEM_LIMIT = 4;

export default function DashboardScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getDashboardCopy(settings.language);
  const router = useRouter();
  const [data, setData] = useState<DashboardData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAllRecent, setShowAllRecent] = useState(false);
  const [googleDisplayName, setGoogleDisplayName] = useState<string | null>(null);
  const [googleDriveConnected, setGoogleDriveConnected] = useState(false);

  const loadDashboard = useCallback(async (isCurrent: () => boolean = () => true) => {
    setLoading(true);
    try {
      const repositories = await getDataLayer();
      const [todos, notes, links, todoGroups, noteGroups, linkGroups, savedAccount] = await Promise.all([
        repositories.todos.list(),
        repositories.notes.list(),
        repositories.links.list(),
        repositories.groups.list("todo"),
        repositories.groups.list("note"),
        repositories.groups.list("link"),
        repositories.metadata.get(DATA_METADATA_KEYS.googleDriveAccount),
      ]);
      if (isCurrent()) {
        const googleAccount = parseGoogleDriveProfile(savedAccount);
        setData({ todos, notes, links, groups: [...todoGroups, ...noteGroups, ...linkGroups] });
        setGoogleDisplayName(googleAccount?.name ?? null);
        setGoogleDriveConnected(googleAccount !== null);
        setError("");
      }
    } catch {
      if (isCurrent()) setError(copy.loadError);
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [copy.loadError]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      void Promise.resolve().then(() => loadDashboard(() => isActive));
      return () => {
        isActive = false;
      };
    }, [loadDashboard]),
  );

  const counts = useMemo(() => getDashboardCounts(data), [data]);
  const recentItems = useMemo(
    () => createRecentItems(data, settings.dateFormat, settings.language),
    [data, settings.dateFormat, settings.language],
  );
  const displayedItems = showAllRecent
    ? recentItems
    : recentItems.slice(0, RECENT_ITEM_LIMIT);

  const navigateTo = (route: (typeof DASHBOARD_FEATURES)[number]["route"]) => {
    router.navigate(route);
  };

  const renderRecentItem = (item: (typeof recentItems)[number], index: number) => (
    <Card
      key={`${item.type}:${item.id}`}
      mode="contained"
      onPress={() => navigateTo(item.route)}
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: 6,
        marginBottom: 2,
      }}
    >
      <Card.Content
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 8,
          paddingVertical: 10,
          borderBottomWidth: index === displayedItems.length - 1 ? 0 : 1,
          borderBottomColor: theme.colors.outlineVariant,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            marginRight: 10,
            borderRadius: 10,
            backgroundColor: item.background,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialCommunityIcons
            name={item.icon as React.ComponentProps<typeof MaterialCommunityIcons>["name"]}
            size={20}
            color={item.color}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            variant="titleSmall"
            numberOfLines={1}
            style={{ color: theme.colors.onSurface, fontFamily: "Inter_600SemiBold" }}
          >
            {item.title}
          </Text>
          <Text
            variant="bodySmall"
            numberOfLines={1}
            style={{ marginTop: 2, color: item.type === "link" ? APP_COLORS.primary : theme.colors.onSurfaceVariant }}
          >
            {item.subtitle}
          </Text>
          <Text variant="labelSmall" style={{ marginTop: 2, color: theme.colors.onSurfaceVariant }}>
            {formatUpdatedAt(item.updatedAt, new Date(), settings.language)}
          </Text>
          <GroupNameLabel groupId={item.groupId} groups={data.groups} />
        </View>
        <View
          style={{
            marginLeft: 8,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 6,
            backgroundColor: item.background,
          }}
        >
          <Text variant="labelSmall" style={{ color: item.color }}>
            {item.type === "todo" ? copy.todo : item.type === "note" ? copy.note : copy.link}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text
            variant="headlineSmall"
            style={{ flex: 1, color: theme.colors.onSurface, fontFamily: "Inter_700Bold" }}
          >
            {getWelcomeMessage(googleDisplayName, copy)}
          </Text>
          <IconButton
            icon="cog-outline"
            size={22}
            accessibilityLabel={copy.settings}
            onPress={() => router.push("/settings")}
          />
        </View>
        <Text variant="bodySmall" style={{ marginTop: 4, color: theme.colors.onSurfaceVariant }}>
          {copy.title}
        </Text>

        <Card
          mode="contained"
          onPress={() => router.push("/settings/google-drive")}
          style={{ marginTop: 18, backgroundColor: theme.colors.surface, borderRadius: 10 }}
        >
          <Card.Content style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12 }}>
            <View
              style={{
                width: 42,
                height: 42,
                marginRight: 12,
                borderRadius: 10,
                backgroundColor: APP_COLORS.primaryLight,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialCommunityIcons name="google-drive" size={24} color="#4285F4" />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="titleSmall" style={{ fontFamily: "Inter_600SemiBold" }}>
                {copy.driveTitle}
              </Text>
              <Text variant="bodySmall" style={{ marginTop: 3, color: theme.colors.onSurfaceVariant }}>
                {googleDriveConnected ? copy.driveDescriptionConnected : copy.driveDescription}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", marginLeft: 8 }}>
              <Text variant="labelSmall" style={{ color: APP_COLORS.textSecondary }}>
                {googleDriveConnected ? copy.driveStatusConnected : copy.driveStatus}
              </Text>
              <Text variant="labelSmall" style={{ marginTop: 2, color: APP_COLORS.textPlaceholder }}>
                Google Drive
              </Text>
            </View>
          </Card.Content>
        </Card>

        <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
          {DASHBOARD_FEATURES.map((feature) => (
            <Card
              key={feature.type}
              mode="contained"
              onPress={() => navigateTo(feature.route)}
              style={{ flex: 1, borderRadius: 10, backgroundColor: feature.background }}
            >
              <Card.Content style={{ paddingVertical: 10, paddingHorizontal: 12 }}>
                <Text variant="headlineSmall" style={{ color: feature.color, fontFamily: "Inter_700Bold" }}>
                  {loading ? "—" : counts[feature.type]}
                </Text>
                <Text variant="labelMedium" style={{ marginTop: 2, color: APP_COLORS.textOnFeature }}>
                  {feature.type === "todo" ? copy.todos : feature.type === "note" ? copy.notes : copy.links}
                </Text>
              </Card.Content>
            </Card>
          ))}
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 24, marginBottom: 8 }}>
          <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold", color: theme.colors.onSurface }}>
            {copy.recentTitle}
          </Text>
          {recentItems.length > RECENT_ITEM_LIMIT ? (
            <Button compact mode="text" onPress={() => setShowAllRecent((value) => !value)}>
              {showAllRecent ? copy.seeLess : copy.seeAll}
            </Button>
          ) : null}
        </View>

        {loading ? (
          <View style={{ paddingVertical: 32, alignItems: "center" }}>
            <ActivityIndicator animating color={APP_COLORS.primary} />
          </View>
        ) : error ? (
          <View style={{ alignItems: "center", paddingVertical: 20 }}>
            <Text variant="bodyMedium" style={{ color: theme.colors.error, textAlign: "center" }}>
              {error}
            </Text>
            <Button onPress={() => void loadDashboard()}>
              {copy.tryAgain}
            </Button>
          </View>
        ) : recentItems.length ? (
          <View>{displayedItems.map(renderRecentItem)}</View>
        ) : (
          <Card mode="contained" style={{ backgroundColor: theme.colors.surface, borderRadius: 8 }}>
            <Card.Content style={{ paddingVertical: 18, alignItems: "center" }}>
              <MaterialCommunityIcons name="history" size={28} color={APP_COLORS.textPlaceholder} />
              <Text variant="bodyMedium" style={{ marginTop: 8, color: theme.colors.onSurfaceVariant, textAlign: "center" }}>
                {copy.empty}
              </Text>
            </Card.Content>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
