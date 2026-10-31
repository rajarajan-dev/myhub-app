import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Button, IconButton, Portal, Snackbar, Switch, Text, TextInput, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { getDataLayer, type Note } from "@/data";
import { DataValidationError } from "@/data/validation";
import { getNotesCopy } from "@/localization/screens/notes";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { getNoteForm, saveNote, type NoteForm } from "./notes.logic";

export default function NoteFormScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getNotesCopy(settings.language);
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const noteId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [form, setForm] = useState<NoteForm>(() => getNoteForm());
  const [loading, setLoading] = useState(Boolean(noteId));
  const [saving, setSaving] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!noteId) return;
    let active = true;
    void getDataLayer().then((data) => data.notes.getById(noteId)).then((note) => {
      if (!active) return;
      if (!note) { setMessage(copy.loadError); return; }
      setEditingNote(note);
      setForm(getNoteForm(note));
    }).catch(() => { if (active) setMessage(copy.loadError); }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [copy.loadError, noteId]);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", (event) => { setKeyboardVisible(true); setKeyboardHeight(event.endCoordinates.height); });
    const hide = Keyboard.addListener("keyboardDidHide", () => { setKeyboardVisible(false); setKeyboardHeight(0); });
    return () => { show.remove(); hide.remove(); };
  }, []);

  const close = () => {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/notes");
  };

  const handleSave = async () => {
    if (noteId && !editingNote) return;
    setSaving(true);
    try {
      await saveNote((await getDataLayer()).notes, form, editingNote);
      close();
    } catch (error) {
      setMessage(error instanceof DataValidationError ? copy.invalidTitle : copy.saveError);
    } finally { setSaving(false); }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "bottom", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={{ height: 52, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <IconButton icon="close" accessibilityLabel={copy.cancel} onPress={close} />
            <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold", color: theme.colors.onSurface }}>{editingNote ? copy.edit : copy.create}</Text>
            <Button mode="text" onPress={() => void handleSave()} loading={saving} disabled={saving || loading || Boolean(noteId && !editingNote)}>{copy.saveButton}</Button>
          </View>
          {loading ? <View style={{ flex: 1 }} /> : (
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
              <TextInput mode="outlined" placeholder={copy.titleLabel} value={form.title} onChangeText={(title) => setForm((current) => ({ ...current, title }))} autoCapitalize="sentences" returnKeyType="done" submitBehavior="blurAndSubmit" onSubmitEditing={Keyboard.dismiss} style={{ marginTop: 8, marginBottom: 12, backgroundColor: theme.colors.surface }} accessibilityLabel={copy.titleLabel} />
              <TextInput mode="outlined" placeholder={copy.contentLabel} value={form.content} onChangeText={(content) => setForm((current) => ({ ...current, content }))} multiline numberOfLines={8} textAlignVertical="top" submitBehavior="newline" style={{ minHeight: 220, marginBottom: 8, backgroundColor: theme.colors.surface }} accessibilityLabel={copy.contentLabel} />
              <View style={{ minHeight: 48, marginVertical: 6, flexDirection: "row", alignItems: "center" }}>
                <MaterialCommunityIcons name="star-outline" size={20} color={theme.colors.onSurface} />
                <Text style={{ flex: 1, marginLeft: 12, color: theme.colors.onSurface }}>{copy.pin}</Text>
                <Switch value={form.isPinned} onValueChange={(isPinned) => setForm((current) => ({ ...current, isPinned }))} color={APP_COLORS.notes} accessibilityLabel={copy.pin} />
              </View>
            </ScrollView>
          )}
        </KeyboardAvoidingView>
        <Snackbar visible={Boolean(message)} onDismiss={() => setMessage("")}>{message}</Snackbar>
        {keyboardVisible ? (
          <Portal><View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: keyboardHeight, alignItems: "flex-end", paddingHorizontal: 16, paddingVertical: 4, backgroundColor: theme.colors.surface, borderTopWidth: 1, borderTopColor: theme.colors.outlineVariant }}><Button icon="check" mode="text" onPress={Keyboard.dismiss}>{copy.done}</Button></View></Portal>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
