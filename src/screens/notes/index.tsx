import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, View } from "react-native";
import { ActivityIndicator, Button, Card, FAB, IconButton, Menu, SegmentedButtons, Snackbar, Text, TextInput, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { APP_COLORS } from "@/constants/app";
import { getDataLayer, type ItemGroup, type Note } from "@/data";
import { GroupFilterBar } from "@/screens/shared/GroupFilterBar";
import { filterByGroup } from "@/screens/shared/group-logic";
import { GroupNameLabel } from "@/screens/shared/GroupNameLabel";
import { getNotesCopy } from "@/localization/screens/notes";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { formatAppDate, type DateFormatPreference } from "@/settings/app-settings";
import { filterNotes, getNotePreview, toggleNotePinned, type NoteFilter } from "./notes.logic";

function formatUpdatedAt(value: string, dateFormat: DateFormatPreference, language: "en" | "ta" | "hi"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return formatAppDate(localDate, dateFormat, language);
}

export default function NotesScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getNotesCopy(settings.language);
  const [notes, setNotes] = useState<Note[]>([]);
  const [groups, setGroups] = useState<ItemGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null | undefined>(undefined);
  const [filter, setFilter] = useState<NoteFilter>("all");
  const [search, setSearch] = useState("");
  const [searchVisible, setSearchVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState("");

  const loadNotes = useCallback(async () => {
    try {
      const data = await getDataLayer();
      const [items, itemGroups] = await Promise.all([data.notes.list(), data.groups.list("note")]);
      setNotes(items); setGroups(itemGroups);
      setError("");
    } catch { setError(copy.loadError); }
    finally { setLoading(false); }
  }, [copy.loadError]);
  useFocusEffect(useCallback(() => { void loadNotes(); }, [loadNotes]));

  const visibleNotes = useMemo(() => filterByGroup(filterNotes(notes, filter, search), selectedGroupId), [notes, filter, search, selectedGroupId]);
  const selectFilter = (value: string) => setFilter(value as NoteFilter);

  const handleTogglePinned = async (note: Note) => {
    try { await toggleNotePinned((await getDataLayer()).notes, note); await loadNotes(); }
    catch { setSnackbar(copy.pinError); }
  };

  const renderNote = ({ item }: { item: Note }) => (
    <Card mode="contained" onPress={() => router.push({ pathname: "/note/[id]", params: { id: item.id } })} style={{ marginBottom: 10, backgroundColor: theme.colors.surface, borderRadius: 6 }}>
      <Card.Content style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12 }}>
        <View style={{ width: 42, height: 42, marginRight: 12, borderRadius: 10, backgroundColor: APP_COLORS.notesLight, alignItems: "center", justifyContent: "center" }}>
          <MaterialCommunityIcons name="note-text-outline" size={22} color={APP_COLORS.notes} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="titleSmall" numberOfLines={1} style={{ fontFamily: "Inter_600SemiBold" }}>{item.title}</Text>
          <Text variant="bodySmall" numberOfLines={1} style={{ marginTop: 3, color: theme.colors.onSurfaceVariant }}>{getNotePreview(item.content) || copy.noContent}</Text>
          <Text variant="labelSmall" style={{ marginTop: 3, color: theme.colors.onSurfaceVariant }}>{formatUpdatedAt(item.updatedAt, settings.dateFormat, settings.language)}</Text>
          <GroupNameLabel groupId={item.groupId} groups={groups} />
        </View>
        <IconButton icon={item.isPinned ? "star" : "star-outline"} iconColor={item.isPinned ? APP_COLORS.notes : APP_COLORS.textPlaceholder} size={20} accessibilityLabel={item.isPinned ? copy.unpin : copy.pin} onPress={() => void handleTogglePinned(item)} />
      </Card.Content>
    </Card>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12 }}>
        <View style={{ minHeight: 42, flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
          <Text variant="headlineSmall" style={{ flex: 1, color: theme.colors.onSurface }}>{copy.title}</Text>
          <IconButton icon={searchVisible ? "close" : "magnify"} size={21} accessibilityLabel={copy.search} onPress={() => { setSearchVisible((visible) => !visible); setSearch(""); }} />
          <Menu
            visible={menuVisible}
            onDismiss={() => setMenuVisible(false)}
            anchor={<IconButton icon="dots-horizontal" size={21} accessibilityLabel={copy.moreOptions} onPress={() => setMenuVisible(true)} />}
          >
            <Menu.Item leadingIcon="refresh" title={copy.refresh} onPress={() => { setMenuVisible(false); setLoading(true); void loadNotes(); }} />
          </Menu>
        </View>
        {searchVisible ? <TextInput mode="outlined" placeholder={copy.search} value={search} onChangeText={setSearch} left={<TextInput.Icon icon="magnify" />} style={{ marginBottom: 10, backgroundColor: theme.colors.surface }} accessibilityLabel={copy.search} /> : null}
        <SegmentedButtons value={filter} onValueChange={selectFilter} buttons={[{ value: "all", label: copy.all }, { value: "pinned", label: copy.pinned }, { value: "recent", label: copy.recent }]} style={{ marginBottom: 16 }} />
        <GroupFilterBar groups={groups} selectedGroupId={selectedGroupId} language={settings.language} onSelect={setSelectedGroupId}
          onCreate={async (name, color) => { await (await getDataLayer()).groups.create({ name, color, feature: "note" }); await loadNotes(); }}
          onRename={async (id, name) => { await (await getDataLayer()).groups.update(id, { name }); await loadNotes(); }}
          onSetColor={async (id, color) => { await (await getDataLayer()).groups.update(id, { color }); await loadNotes(); }}
          onDelete={async (id) => { await (await getDataLayer()).groups.softDelete(id); if (selectedGroupId === id) setSelectedGroupId(undefined); await loadNotes(); }} />
        {loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator animating color={APP_COLORS.notes} /></View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}><Text style={{ color: theme.colors.error, textAlign: "center" }}>{error}</Text><Button onPress={() => { setLoading(true); void loadNotes(); }}>{copy.retry}</Button></View>
        ) : visibleNotes.length ? (
          <FlatList data={visibleNotes} keyExtractor={(item) => item.id} renderItem={renderNote} contentContainerStyle={{ paddingBottom: 92 }} keyboardShouldPersistTaps="handled" />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}>
            <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: APP_COLORS.notesLight, alignItems: "center", justifyContent: "center", marginBottom: 16 }}><MaterialCommunityIcons name="note-text-outline" size={30} color={APP_COLORS.notes} /></View>
            <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold" }}>{search ? copy.noMatch : filter === "pinned" ? copy.noPinned : copy.empty}</Text>
            <Text variant="bodyMedium" style={{ marginTop: 6, color: theme.colors.onSurfaceVariant, textAlign: "center" }}>{search ? copy.trySearch : copy.emptyDescription}</Text>
          </View>
        )}
      </View>
      <FAB icon="plus" color={APP_COLORS.white} style={{ position: "absolute", right: 18, bottom: 16, backgroundColor: APP_COLORS.primary, borderRadius: 28 }} onPress={() => router.push({ pathname: "/note/add", params: selectedGroupId ? { groupId: selectedGroupId } : {} })} accessibilityLabel={copy.add} />
      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar("")} duration={2500}>{snackbar}</Snackbar>
    </SafeAreaView>
  );
}
