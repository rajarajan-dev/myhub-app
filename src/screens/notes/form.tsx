import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Button, IconButton, Portal, Snackbar, Switch, Text, TextInput, useTheme } from "react-native-paper";
import { EnrichedMarkdownTextInput, type EnrichedMarkdownTextInputInstance, type StyleState } from "react-native-enriched-markdown";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { getDataLayer, type ItemGroup, type Note } from "@/data";
import { DataValidationError } from "@/data/validation";
import { getNotesCopy } from "@/localization/screens/notes";
import { GroupPicker } from "@/screens/shared/GroupFilterBar";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { getNoteForm, saveNote, type NoteForm } from "./notes.logic";

export default function NoteFormScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getNotesCopy(settings.language);
  const params = useLocalSearchParams<{ id?: string | string[]; groupId?: string | string[] }>();
  const noteId = Array.isArray(params.id) ? params.id[0] : params.id;
  const defaultGroupId = Array.isArray(params.groupId) ? params.groupId[0] : params.groupId;
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [form, setForm] = useState<NoteForm>(() => getNoteForm(null, defaultGroupId ?? null));
  const [groups, setGroups] = useState<ItemGroup[]>([]);
  const [loading, setLoading] = useState(Boolean(noteId));
  const [saving, setSaving] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [message, setMessage] = useState("");
  const editorRef = useRef<EnrichedMarkdownTextInputInstance>(null);
  const [formatState, setFormatState] = useState<StyleState | null>(null);

  useEffect(() => {
    let active = true;
    void getDataLayer().then((data) => data.groups.list("note")).then((items) => { if (active) setGroups(items); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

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
      const content = await editorRef.current?.getMarkdown() ?? form.content;
      await saveNote((await getDataLayer()).notes, { ...form, content }, editingNote);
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
              <GroupPicker groups={groups} groupId={form.groupId} language={settings.language}
                onChange={(groupId) => setForm((current) => ({ ...current, groupId }))}
                onCreate={async (name, color) => { const repository = (await getDataLayer()).groups; const group = await repository.create({ name, color, feature: "note" }); setGroups((current) => [...current, group].sort((a, b) => a.name.localeCompare(b.name))); return group; }}
                onRename={async (id, name) => { await (await getDataLayer()).groups.update(id, { name }); setGroups((current) => current.map((group) => group.id === id ? { ...group, name } : group).sort((a, b) => a.name.localeCompare(b.name))); }}
                onSetColor={async (id, color) => { await (await getDataLayer()).groups.update(id, { color }); setGroups((current) => current.map((group) => group.id === id ? { ...group, color } : group)); }}
                onDelete={async (id) => { await (await getDataLayer()).groups.softDelete(id); setGroups((current) => current.filter((group) => group.id !== id)); }} />
              <View style={{ marginBottom: 12, borderWidth: 1, borderColor: theme.colors.outline, borderRadius: 8, backgroundColor: theme.colors.surface, overflow: "hidden" }}>
                <View accessibilityRole="toolbar" style={{ minHeight: 44, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: theme.colors.outlineVariant, paddingHorizontal: 4 }}>
                  <IconButton icon="format-bold" size={19} accessibilityLabel={copy.bold} iconColor={formatState?.bold.isActive ? theme.colors.primary : theme.colors.onSurfaceVariant} onPress={() => editorRef.current?.toggleBold()} />
                  <IconButton icon="format-italic" size={19} accessibilityLabel={copy.italic} iconColor={formatState?.italic.isActive ? theme.colors.primary : theme.colors.onSurfaceVariant} onPress={() => editorRef.current?.toggleItalic()} />
                  <IconButton icon="format-underline" size={19} accessibilityLabel={copy.underline} iconColor={formatState?.underline.isActive ? theme.colors.primary : theme.colors.onSurfaceVariant} onPress={() => editorRef.current?.toggleUnderline()} />
                  <View style={{ width: 1, height: 24, backgroundColor: theme.colors.outlineVariant, marginHorizontal: 4 }} />
                  <IconButton icon="format-list-bulleted" size={19} accessibilityLabel={copy.bulletList} iconColor={formatState?.unorderedList.isActive ? theme.colors.primary : theme.colors.onSurfaceVariant} onPress={() => editorRef.current?.toggleUnorderedList()} />
                  <IconButton icon="format-list-numbered" size={19} accessibilityLabel={copy.numberedList} iconColor={formatState?.orderedList.isActive ? theme.colors.primary : theme.colors.onSurfaceVariant} onPress={() => editorRef.current?.toggleOrderedList()} />
                  <View style={{ width: 1, height: 24, backgroundColor: theme.colors.outlineVariant, marginHorizontal: 4 }} />
                  <IconButton icon="format-header-2" size={19} accessibilityLabel={copy.heading} iconColor={formatState?.heading.isActive ? theme.colors.primary : theme.colors.onSurfaceVariant} onPress={() => editorRef.current?.toggleHeading(2)} />
                </View>
                <EnrichedMarkdownTextInput
                  ref={editorRef}
                  defaultValue={form.content}
                  onChangeMarkdown={(content) => setForm((current) => ({ ...current, content }))}
                  onChangeState={setFormatState}
                  placeholder={copy.contentLabel}
                  placeholderTextColor={theme.colors.onSurfaceVariant}
                  autoCapitalize="sentences"
                  markdownShortcuts={{ heading: true, unorderedList: true, orderedList: true }}
                  cursorColor={theme.colors.primary}
                  selectionColor={theme.colors.primary}
                  markdownStyle={{ strong: { color: theme.colors.onSurface }, em: { color: theme.colors.onSurface }, h1: { color: theme.colors.onSurface }, h2: { color: theme.colors.onSurface }, h3: { color: theme.colors.onSurface }, link: { color: theme.colors.primary } }}
                  style={{ minHeight: 220, paddingHorizontal: 14, paddingVertical: 12, color: theme.colors.onSurface, fontSize: 14, lineHeight: 22 }}
                  accessibilityLabel={copy.contentLabel}
                />
              </View>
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
