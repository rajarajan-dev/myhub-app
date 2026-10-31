import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, Button, Card, FAB, IconButton, Menu, SegmentedButtons, Snackbar, Text, TextInput, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { getDataLayer, type LinkRecord } from "@/data";
import { getLinksCopy } from "@/localization/screens/links";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { filterLinks, toggleLinkFavorite, type LinkFilter } from "./links.logic";

export default function LinksScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getLinksCopy(settings.language);
  const [links, setLinks] = useState<LinkRecord[]>([]);
  const [filter, setFilter] = useState<LinkFilter>("all");
  const [search, setSearch] = useState("");
  const [searchVisible, setSearchVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState("");

  const loadLinks = useCallback(async () => {
    try {
      const repository = (await getDataLayer()).links;
      setLinks(await repository.list({ isFavorite: filter === "favorites" ? true : undefined }));
      setError("");
    } catch { setError(copy.loadError); }
    finally { setLoading(false); }
  }, [copy.loadError, filter]);
  useFocusEffect(useCallback(() => { void loadLinks(); }, [loadLinks]));

  const visibleLinks = useMemo(() => filterLinks(links, search), [links, search]);
  const selectFilter = (value: string) => { setLoading(true); setFilter(value as LinkFilter); };

  const handleToggleFavorite = async (link: LinkRecord) => {
    try { await toggleLinkFavorite((await getDataLayer()).links, link); await loadLinks(); }
    catch { setSnackbar(copy.favoriteError); }
  };

  const renderLink = ({ item }: { item: LinkRecord }) => (
    <Card mode="contained" onPress={() => router.push({ pathname: "/link/[id]", params: { id: item.id } })} style={{ marginBottom: 10, backgroundColor: theme.colors.surface, borderRadius: 6 }}>
      <Card.Content style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12 }}>
        <View style={{ width: 42, height: 42, marginRight: 12, borderRadius: 12, backgroundColor: APP_COLORS.linksLight, alignItems: "center", justifyContent: "center" }}><MaterialCommunityIcons name="link-variant" size={22} color={APP_COLORS.links} /></View>
        <View style={{ flex: 1 }}>
          <Text variant="titleSmall" numberOfLines={1} style={{ fontFamily: "Inter_600SemiBold" }}>{item.title}</Text>
          <Text variant="bodySmall" numberOfLines={1} style={{ marginTop: 3, color: APP_COLORS.primary }}>{item.url}</Text>
          {item.description ? <Text variant="bodySmall" numberOfLines={1} style={{ marginTop: 3, color: theme.colors.onSurfaceVariant }}>{item.description}</Text> : null}
        </View>
        <IconButton icon={item.isFavorite ? "star" : "star-outline"} iconColor={item.isFavorite ? APP_COLORS.warning : APP_COLORS.textPlaceholder} size={20} accessibilityLabel={item.isFavorite ? copy.removeFavorite : copy.addFavorite} onPress={() => void handleToggleFavorite(item)} />
      </Card.Content>
    </Card>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12 }}>
        <View style={{ minHeight: 42, flexDirection: "row", alignItems: "center" }}>
          <Text variant="headlineSmall" style={{ flex: 1, color: theme.colors.onSurface }}>{copy.title}</Text>
          <IconButton icon={searchVisible ? "close" : "magnify"} size={21} accessibilityLabel={copy.search} onPress={() => { setSearchVisible((visible) => !visible); setSearch(""); }} />
          <Menu
            visible={menuVisible}
            onDismiss={() => setMenuVisible(false)}
            anchor={<IconButton icon="dots-horizontal" size={21} accessibilityLabel={copy.moreOptions} onPress={() => setMenuVisible(true)} />}
          >
            <Menu.Item leadingIcon="refresh" title={copy.refresh} onPress={() => { setMenuVisible(false); setLoading(true); void loadLinks(); }} />
          </Menu>
        </View>
        <Text variant="bodyMedium" style={{ marginTop: 4, marginBottom: 16, color: theme.colors.onSurfaceVariant }}>{copy.subtitle}</Text>
        {searchVisible ? <TextInput mode="outlined" placeholder={copy.search} value={search} onChangeText={setSearch} left={<TextInput.Icon icon="magnify" />} style={{ marginBottom: 14, backgroundColor: theme.colors.surface }} accessibilityLabel={copy.search} /> : null}
        <SegmentedButtons value={filter} onValueChange={selectFilter} buttons={[{ value: "all", label: copy.all }, { value: "favorites", label: copy.favorites }]} style={{ marginBottom: 16 }} />
        {loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator animating color={APP_COLORS.links} /></View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}><Text style={{ color: theme.colors.error, textAlign: "center" }}>{error}</Text><Button onPress={() => { setLoading(true); void loadLinks(); }}>{copy.retry}</Button></View>
        ) : visibleLinks.length ? (
          <FlatList data={visibleLinks} keyExtractor={(item) => item.id} renderItem={renderLink} contentContainerStyle={{ paddingBottom: 92 }} keyboardShouldPersistTaps="handled" />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}>
            <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: APP_COLORS.linksLight, alignItems: "center", justifyContent: "center", marginBottom: 16 }}><MaterialCommunityIcons name="link-variant" size={30} color={APP_COLORS.links} /></View>
            <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold" }}>{search ? copy.noMatch : filter === "favorites" ? copy.noFavorites : copy.empty}</Text>
            <Text variant="bodyMedium" style={{ marginTop: 6, color: theme.colors.onSurfaceVariant, textAlign: "center" }}>{search ? copy.trySearch : copy.emptyDescription}</Text>
          </View>
        )}
      </View>
      <FAB icon="plus" color={APP_COLORS.white} style={{ position: "absolute", right: 18, bottom: 16, backgroundColor: APP_COLORS.primary, borderRadius: 28 }} onPress={() => router.push("/link/add")} accessibilityLabel={copy.add} />
      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar("")} duration={2500}>{snackbar}</Snackbar>
    </SafeAreaView>
  );
}
