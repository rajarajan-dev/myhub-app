import { APP_COLORS } from "@/constants/app";
import { getDataLayer, type Note } from "@/data";
import { DataValidationError } from "@/data/validation";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  FAB,
  IconButton,
  Portal,
  SegmentedButtons,
  Snackbar,
  Switch,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { formatAppDate, type DateFormatPreference } from "@/settings/app-settings";
import { getNotesCopy } from "@/localization/screens/notes";
import {
  deleteNote,
  filterNotes,
  getNoteForm,
  getNotePreview,
  saveNote,
  toggleNotePinned,
  type NoteFilter,
  type NoteForm,
} from "./notes.logic";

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
  const [filter, setFilter] = useState<NoteFilter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [detailNote, setDetailNote] = useState<Note | null>(null);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deleteConfirmationVisible, setDeleteConfirmationVisible] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [form, setForm] = useState<NoteForm>(() => getNoteForm());
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState("");

  const loadNotes = useCallback(async () => {
    try {
      const repository = (await getDataLayer()).notes;
      const result = await repository.list({
        isPinned: filter === "pinned" ? true : undefined,
      });
      setNotes(result);
      setError("");
    } catch {
      setError(copy.loadError);
    } finally {
      setLoading(false);
    }
  }, [copy.loadError, filter]);

  useEffect(() => {
    void Promise.resolve().then(loadNotes);
  }, [loadNotes]);

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", (event) => {
      setKeyboardVisible(true);
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const visibleNotes = useMemo(
    () => filterNotes(notes, filter, search),
    [notes, filter, search],
  );

  const selectFilter = (value: string) => {
    setLoading(true);
    setFilter(value as NoteFilter);
  };

  const openCreateForm = () => {
    setDetailNote(null);
    setEditingNote(null);
    setForm(getNoteForm());
    setFormVisible(true);
  };

  const openEditForm = (note: Note) => {
    setDetailNote(null);
    setEditingNote(note);
    setForm(getNoteForm(note));
    setFormVisible(true);
  };

  const dismissFormOrKeyboard = () => {
    if (keyboardVisible) {
      Keyboard.dismiss();
      return;
    }
    setFormVisible(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const repository = (await getDataLayer()).notes;
      const result = await saveNote(repository, form, editingNote);
      setFormVisible(false);
      setSnackbar(result === "updated" ? copy.updated : copy.saved);
      await loadNotes();
    } catch (caughtError) {
      setSnackbar(
        caughtError instanceof DataValidationError
          ? copy.invalidTitle
          : copy.saveError,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePinned = async (note: Note) => {
    try {
      await toggleNotePinned((await getDataLayer()).notes, note);
      if (detailNote?.id === note.id) {
        setDetailNote({ ...note, isPinned: !note.isPinned });
      }
      await loadNotes();
    } catch {
      setSnackbar(copy.pinError);
    }
  };

  const handleDelete = async () => {
    if (!detailNote) return;
    try {
      await deleteNote((await getDataLayer()).notes, detailNote);
      setDeleteConfirmationVisible(false);
      setDetailNote(null);
      setSnackbar(copy.deleted);
      await loadNotes();
    } catch {
      setSnackbar(copy.deleteError);
    }
  };

  const renderNote = ({ item }: { item: Note }) => {
    const preview = getNotePreview(item.content);
    return (
      <Card
        mode="contained"
        onPress={() => setDetailNote(item)}
        style={{
          marginBottom: 10,
          backgroundColor: theme.colors.surface,
          borderRadius: 6,
        }}
      >
        <Card.Content style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12 }}>
          <View
            style={{
              width: 42,
              height: 42,
              marginRight: 12,
              borderRadius: 10,
              backgroundColor: APP_COLORS.notesLight,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialCommunityIcons name="note-text-outline" size={22} color={APP_COLORS.notes} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="titleSmall" numberOfLines={1} style={{ fontFamily: "Inter_600SemiBold" }}>
              {item.title}
            </Text>
            <Text variant="bodySmall" numberOfLines={1} style={{ marginTop: 3, color: theme.colors.onSurfaceVariant }}>
              {preview || copy.noContent}
            </Text>
            <Text variant="labelSmall" style={{ marginTop: 3, color: theme.colors.onSurfaceVariant }}>
              {formatUpdatedAt(item.updatedAt, settings.dateFormat, settings.language)}
            </Text>
          </View>
          <IconButton
            icon={item.isPinned ? "star" : "star-outline"}
            iconColor={item.isPinned ? APP_COLORS.notes : APP_COLORS.textPlaceholder}
            size={20}
            accessibilityLabel={item.isPinned ? copy.unpin : copy.pin}
            onPress={() => void handleTogglePinned(item)}
          />
        </Card.Content>
      </Card>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12 }}>
        <Text variant="headlineSmall" style={{ color: theme.colors.onSurface, marginBottom: 12 }}>
          {copy.title}
        </Text>
        <TextInput
          mode="outlined"
          placeholder={copy.search}
          value={search}
          onChangeText={setSearch}
          left={<TextInput.Icon icon="magnify" />}
          style={{ marginBottom: 14, backgroundColor: theme.colors.surface }}
          accessibilityLabel={copy.search}
        />
        <SegmentedButtons
          value={filter}
          onValueChange={selectFilter}
          buttons={[
            { value: "all", label: copy.all },
            { value: "pinned", label: copy.pinned },
            { value: "recent", label: copy.recent },
          ]}
          style={{ marginBottom: 16 }}
        />

        {loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator animating color={APP_COLORS.notes} />
          </View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}>
            <Text style={{ color: theme.colors.error, textAlign: "center" }}>{error}</Text>
            <Button onPress={() => { setLoading(true); void loadNotes(); }}>{copy.retry}</Button>
          </View>
        ) : visibleNotes.length ? (
          <FlatList
            data={visibleNotes}
            keyExtractor={(item) => item.id}
            renderItem={renderNote}
            contentContainerStyle={{ paddingBottom: 92 }}
            keyboardShouldPersistTaps="handled"
          />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}>
            <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: APP_COLORS.notesLight, alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
              <MaterialCommunityIcons name="note-text-outline" size={30} color={APP_COLORS.notes} />
            </View>
            <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold" }}>
              {search ? copy.noMatch : filter === "pinned" ? copy.noPinned : copy.empty}
            </Text>
            <Text variant="bodyMedium" style={{ marginTop: 6, color: theme.colors.onSurfaceVariant, textAlign: "center" }}>
              {search ? copy.trySearch : copy.emptyDescription}
            </Text>
          </View>
        )}
      </View>

      <FAB
        icon="plus"
        label={copy.add}
        color={APP_COLORS.white}
        style={{ position: "absolute", right: 20, bottom: 18, backgroundColor: APP_COLORS.primary }}
        onPress={openCreateForm}
        accessibilityLabel={copy.add}
      />

      <Dialog visible={formVisible} onDismiss={dismissFormOrKeyboard} style={{ borderRadius: 8 }}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Dialog.Title>{editingNote ? copy.edit : copy.create}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label={copy.titleLabel}
              mode="outlined"
              value={form.title}
              onChangeText={(title) => setForm((current) => ({ ...current, title }))}
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={Keyboard.dismiss}
              autoCapitalize="sentences"
              style={{ marginBottom: 12, backgroundColor: theme.colors.surface }}
            />
            <TextInput
              label={copy.contentLabel}
              mode="outlined"
              value={form.content}
              onChangeText={(content) => setForm((current) => ({ ...current, content }))}
              multiline
              numberOfLines={8}
              textAlignVertical="top"
              submitBehavior="newline"
              style={{ minHeight: 180, backgroundColor: theme.colors.surface }}
            />
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
              <Text variant="bodyMedium">{copy.pin}</Text>
              <Switch
                value={form.isPinned}
                onValueChange={(isPinned) => setForm((current) => ({ ...current, isPinned }))}
                color={APP_COLORS.notes}
                accessibilityLabel={copy.pin}
              />
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setFormVisible(false)}>{copy.cancel}</Button>
            <Button mode="contained" onPress={() => void handleSave()} loading={saving} disabled={saving}>
              {copy.saveButton}
            </Button>
          </Dialog.Actions>
        </KeyboardAvoidingView>
      </Dialog>

      <Dialog visible={Boolean(detailNote)} onDismiss={() => setDetailNote(null)} style={{ borderRadius: 8 }}>
        {detailNote ? (
          <View>
            <Dialog.Title>{detailNote.title}</Dialog.Title>
            <Dialog.Content>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
                {copy.updatedPrefix} {formatUpdatedAt(detailNote.updatedAt, settings.dateFormat, settings.language)}
              </Text>
              <ScrollView style={{ maxHeight: 360 }}>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>{detailNote.content || copy.noContent}</Text>
              </ScrollView>
            </Dialog.Content>
            <Dialog.Actions>
              <IconButton
                icon={detailNote.isPinned ? "star" : "star-outline"}
                iconColor={APP_COLORS.notes}
                accessibilityLabel={detailNote.isPinned ? copy.unpin : copy.pin}
                onPress={() => void handleTogglePinned(detailNote)}
              />
              <IconButton icon="delete-outline" iconColor={APP_COLORS.highPriority} accessibilityLabel={copy.delete} onPress={() => setDeleteConfirmationVisible(true)} />
              <Button onPress={() => openEditForm(detailNote)}>{copy.edit}</Button>
            </Dialog.Actions>
          </View>
        ) : null}
      </Dialog>

      <Dialog visible={deleteConfirmationVisible} onDismiss={() => setDeleteConfirmationVisible(false)} style={{ borderRadius: 8 }}>
        <Dialog.Title>{copy.deleteConfirmTitle}</Dialog.Title>
        <Dialog.Content><Text variant="bodyMedium">{copy.deleteConfirmation}</Text></Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setDeleteConfirmationVisible(false)}>{copy.cancel}</Button>
          <Button textColor={APP_COLORS.highPriority} onPress={() => void handleDelete()}>{copy.confirmDelete}</Button>
        </Dialog.Actions>
      </Dialog>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar("")} duration={2500}>
        {snackbar}
      </Snackbar>
      {formVisible && keyboardVisible ? (
        <Portal>
          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: keyboardHeight,
              alignItems: "flex-end",
              paddingHorizontal: 16,
              paddingVertical: 4,
              backgroundColor: theme.colors.surface,
              borderTopWidth: 1,
              borderTopColor: theme.colors.outlineVariant,
            }}
          >
            <Button icon="check" mode="text" onPress={Keyboard.dismiss}>
              {copy.done}
            </Button>
          </View>
        </Portal>
      ) : null}
    </SafeAreaView>
  );
}
