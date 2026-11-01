import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Button, Dialog, IconButton, Snackbar, Text, useTheme } from "react-native-paper";
import { EnrichedMarkdownText } from "react-native-enriched-markdown";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { DIALOG_SURFACE_STYLE } from "@/theme/paper";
import { getDataLayer, type ItemGroup, type Note } from "@/data";
import { GroupNameLabel } from "@/screens/shared/GroupNameLabel";
import { getNotesCopy } from "@/localization/screens/notes";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { formatAppDate, type DateFormatPreference } from "@/settings/app-settings";
import { deleteNote, toggleNotePinned } from "./notes.logic";

function formatUpdatedAt(value: string, dateFormat: DateFormatPreference, language: "en" | "ta" | "hi"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return formatAppDate(localDate, dateFormat, language);
}

export default function NoteDetailScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getNotesCopy(settings.language);
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const noteId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [note, setNote] = useState<Note | null>(null);
  const [groups, setGroups] = useState<ItemGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [message, setMessage] = useState("");

  const loadNote = useCallback(async () => {
    try {
      const data = await getDataLayer();
      const [item, itemGroups] = await Promise.all([noteId ? data.notes.getById(noteId) : null, data.groups.list("note")]);
      setNote(item);
      setGroups(itemGroups);
    }
    catch { setMessage(copy.loadError); setNote(null); }
    finally { setLoading(false); }
  }, [copy.loadError, noteId]);
  useFocusEffect(useCallback(() => { void loadNote(); }, [loadNote]));

  const togglePinned = async () => {
    if (!note) return;
    try { await toggleNotePinned((await getDataLayer()).notes, note); setNote({ ...note, isPinned: !note.isPinned }); }
    catch { setMessage(copy.pinError); }
  };
  const removeNote = async () => {
    if (!note) return;
    try {
      await deleteNote((await getDataLayer()).notes, note);
      if (router.canGoBack()) router.back(); else router.replace("/(tabs)/notes");
    } catch { setMessage(copy.deleteError); }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right", "bottom"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1 }}>
        <View style={{ height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 8 }}>
          <IconButton icon="arrow-left" accessibilityLabel={copy.cancel} onPress={() => router.back()} />
          <View style={{ flex: 1 }} />
          {note ? <IconButton icon={note.isPinned ? "star" : "star-outline"} iconColor={APP_COLORS.notes} accessibilityLabel={note.isPinned ? copy.unpin : copy.pin} onPress={() => void togglePinned()} /> : null}
          <IconButton icon="pencil-outline" accessibilityLabel={copy.edit} disabled={!note} onPress={() => note && router.push({ pathname: "/note/add", params: { id: note.id } })} />
          <IconButton icon="delete-outline" iconColor={APP_COLORS.highPriority} accessibilityLabel={copy.delete} disabled={!note} onPress={() => setDeleteVisible(true)} />
        </View>
        {loading ? null : note ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: APP_COLORS.notesLight, alignItems: "center", justifyContent: "center" }}><MaterialCommunityIcons name="note-text-outline" size={22} color={APP_COLORS.notes} /></View>
              <Text variant="titleLarge" style={{ flex: 1, fontFamily: "Inter_600SemiBold", color: theme.colors.onSurface }}>{note.title}</Text>
            </View>
            <Text variant="labelSmall" style={{ marginTop: 8, marginBottom: 20, color: theme.colors.onSurfaceVariant }}>
              {copy.updatedPrefix} {formatUpdatedAt(note.updatedAt, settings.dateFormat, settings.language)}
            </Text>
            <GroupNameLabel groupId={note.groupId} groups={groups} />
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
              {note.content.trim() ? (
                <EnrichedMarkdownText
                  markdown={note.content}
                  markdownStyle={{
                    paragraph: { color: theme.colors.onSurface, fontSize: 16, lineHeight: 24 },
                    h1: { color: theme.colors.onSurface, fontSize: 26, fontWeight: "700" },
                    h2: { color: theme.colors.onSurface, fontSize: 22, fontWeight: "600" },
                    h3: { color: theme.colors.onSurface, fontSize: 19, fontWeight: "600" },
                    link: { color: theme.colors.primary },
                  }}
                />
              ) : <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, lineHeight: 24 }}>{copy.noContent}</Text>}
            </ScrollView>
          </View>
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}><Text style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}>{message || copy.loadError}</Text><Button onPress={() => router.back()}>{copy.cancel}</Button></View>
        )}
        <Dialog visible={deleteVisible} onDismiss={() => setDeleteVisible(false)} style={DIALOG_SURFACE_STYLE}>
          <Dialog.Title>{copy.deleteConfirmTitle}</Dialog.Title><Dialog.Content><Text>{copy.deleteConfirmation}</Text></Dialog.Content>
          <Dialog.Actions><Button onPress={() => setDeleteVisible(false)}>{copy.cancel}</Button><Button textColor={APP_COLORS.highPriority} onPress={() => void removeNote()}>{copy.confirmDelete}</Button></Dialog.Actions>
        </Dialog>
        <Snackbar visible={Boolean(message)} onDismiss={() => setMessage("")}>{message}</Snackbar>
      </View>
    </SafeAreaView>
  );
}
