import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { StatusBar } from "expo-status-bar";
import { Button, Dialog, IconButton, Portal, RadioButton, Snackbar, Surface, Switch, Text, TextInput, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { DIALOG_SURFACE_STYLE } from "@/theme/paper";
import { getDataLayer, type ItemGroup, type Todo, type TodoPriority } from "@/data";
import { DataValidationError } from "@/data/validation";
import { getTodosCopy } from "@/localization/screens/todos";
import { GroupPicker } from "@/screens/shared/GroupFilterBar";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { formatAppDate } from "@/settings/app-settings";
import { getLocalDateString, getLocalTimeString, getTodoForm, parseLocalDate, parseLocalTime, saveTodo, type TodoForm } from "./todos.logic";

const PRIORITY_COLORS: Record<TodoPriority, string> = {
  low: APP_COLORS.success,
  medium: APP_COLORS.warning,
  high: APP_COLORS.highPriority,
};

function formatTime(value: string, language: "en" | "ta" | "hi"): string {
  const [hours, minutes] = value.split(":").map(Number);
  const locales = { en: "en-US", ta: "ta-IN", hi: "hi-IN" };
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(locales[language], { hour: "numeric", minute: "2-digit" });
}

export default function TodoFormScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getTodosCopy(settings.language);
  const params = useLocalSearchParams<{ id?: string | string[]; groupId?: string | string[] }>();
  const todoId = Array.isArray(params.id) ? params.id[0] : params.id;
  const defaultGroupId = Array.isArray(params.groupId) ? params.groupId[0] : params.groupId;
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [form, setForm] = useState<TodoForm>(() => getTodoForm(null, defaultGroupId ?? null));
  const [groups, setGroups] = useState<ItemGroup[]>([]);
  const [loading, setLoading] = useState(Boolean(todoId));
  const [saving, setSaving] = useState(false);
  const [activePicker, setActivePicker] = useState<"date" | "time" | null>(null);
  const [priorityDialogVisible, setPriorityDialogVisible] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void getDataLayer().then((data) => data.groups.list("todo")).then((items) => { if (active) setGroups(items); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!todoId) return;
    let active = true;
    void getDataLayer().then((data) => data.todos.getById(todoId)).then((todo) => {
      if (!active) return;
      if (!todo) {
        setMessage(copy.loadError);
        return;
      }
      setEditingTodo(todo);
      setForm(getTodoForm(todo));
    }).catch(() => {
      if (active) setMessage(copy.loadError);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [copy.loadError, todoId]);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", (event) => {
      setKeyboardVisible(true);
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);
    });
    return () => { show.remove(); hide.remove(); };
  }, []);

  const close = () => {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/todos");
  };

  const handleSave = async () => {
    if (todoId && !editingTodo) return;
    setSaving(true);
    try {
      await saveTodo((await getDataLayer()).todos, form, editingTodo);
      Keyboard.dismiss();
      close();
    } catch (error) {
      setMessage(error instanceof DataValidationError
        ? error.field === "title" ? copy.invalidTitle : copy.invalidData
        : copy.saveError);
    } finally {
      setSaving(false);
    }
  };

  const setPriority = (priority: TodoPriority) => {
    setForm((current) => ({ ...current, priority }));
    setPriorityDialogVisible(false);
  };

  const rowStyle = { minHeight: 48, marginVertical: 6, flexDirection: "row" as const, alignItems: "center" as const };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "bottom", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={{ height: 52, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <IconButton icon="close" accessibilityLabel={copy.cancel} onPress={close} />
            <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold", color: theme.colors.onSurface }}>{editingTodo ? copy.editTodo : copy.createTodo}</Text>
            <Button mode="text" onPress={() => void handleSave()} loading={saving} disabled={saving || loading || Boolean(todoId && !editingTodo)}>{copy.save}</Button>
          </View>

          {loading ? <View style={{ flex: 1 }} /> : (
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
              <TextInput
                mode="outlined"
                placeholder={copy.titleLabel}
                value={form.title}
                onChangeText={(title) => setForm((current) => ({ ...current, title }))}
                autoCapitalize="sentences"
                returnKeyType="done"
                submitBehavior="blurAndSubmit"
                onSubmitEditing={Keyboard.dismiss}
                style={{ marginTop: 8, marginBottom: 12, backgroundColor: theme.colors.surface }}
                accessibilityLabel={copy.titleLabel}
              />
              <TextInput
                mode="outlined"
                placeholder={copy.descriptionLabel}
                value={form.description}
                onChangeText={(description) => setForm((current) => ({ ...current, description }))}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                style={{ minHeight: 92, marginBottom: 12, backgroundColor: theme.colors.surface }}
                accessibilityLabel={copy.descriptionLabel}
              />
              <GroupPicker groups={groups} groupId={form.groupId} language={settings.language}
                onChange={(groupId) => setForm((current) => ({ ...current, groupId }))}
                onCreate={async (name, color) => { const repository = (await getDataLayer()).groups; const group = await repository.create({ name, color, feature: "todo" }); setGroups((current) => [...current, group].sort((a, b) => a.name.localeCompare(b.name))); return group; }}
                onRename={async (id, name) => { await (await getDataLayer()).groups.update(id, { name }); setGroups((current) => current.map((group) => group.id === id ? { ...group, name } : group).sort((a, b) => a.name.localeCompare(b.name))); }}
                onSetColor={async (id, color) => { await (await getDataLayer()).groups.update(id, { color }); setGroups((current) => current.map((group) => group.id === id ? { ...group, color } : group)); }}
                onDelete={async (id) => { await (await getDataLayer()).groups.softDelete(id); setGroups((current) => current.filter((group) => group.id !== id)); }} />

              <View style={rowStyle}>
                <Pressable
                  style={{ flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center" }}
                  onPress={() => setActivePicker(activePicker === "date" ? null : "date")}
                  accessibilityRole="button"
                  accessibilityLabel={copy.dueDate}
                >
                  <MaterialCommunityIcons name="calendar-blank-outline" size={20} color={theme.colors.onSurface} />
                  <Text style={{ flex: 1, marginLeft: 12, color: theme.colors.onSurface }}>{copy.dueDate}</Text>
                  {form.dueDate ? <Text style={{ color: APP_COLORS.primary, fontFamily: "Inter_500Medium" }}>{formatAppDate(form.dueDate, settings.dateFormat, settings.language)}</Text> : null}
                </Pressable>
                {form.dueDate ? <IconButton icon="close" size={16} accessibilityLabel={copy.clearDateTime} onPress={() => setForm((current) => ({ ...current, dueDate: null, dueTime: null }))} /> : <IconButton icon="calendar-plus" size={18} accessibilityLabel={copy.dueDate} onPress={() => setActivePicker("date")} />}
              </View>
              {Platform.OS === "android" && activePicker === "date" ? (
                <DateTimePicker
                  value={parseLocalDate(form.dueDate)} mode="date" display="default"
                  presentation="dialog" accentColor={APP_COLORS.primary}
                  onValueChange={(_event, date) => { setForm((current) => ({ ...current, dueDate: getLocalDateString(date) })); if (Platform.OS === "android") setActivePicker(null); }}
                  onDismiss={() => setActivePicker(null)}
                />
              ) : null}
              <View style={rowStyle}>
                <Pressable
                  style={{ flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center" }}
                  disabled={!form.dueDate}
                  onPress={() => setActivePicker(activePicker === "time" ? null : "time")}
                  accessibilityRole="button"
                  accessibilityLabel={copy.time}
                  accessibilityState={{ disabled: !form.dueDate }}
                >
                  <MaterialCommunityIcons name="clock-time-four-outline" size={20} color={theme.colors.onSurface} />
                  <Text style={{ flex: 1, marginLeft: 12, color: theme.colors.onSurface }}>{copy.time}</Text>
                  {form.dueTime ? <Text style={{ color: APP_COLORS.primary, fontFamily: "Inter_500Medium" }}>{formatTime(form.dueTime, settings.language)}</Text> : null}
                </Pressable>
                {form.dueTime ? <IconButton icon="close" size={16} accessibilityLabel={copy.clearDateTime} onPress={() => setForm((current) => ({ ...current, dueTime: null }))} /> : <IconButton icon="clock-plus-outline" size={18} accessibilityLabel={copy.time} disabled={!form.dueDate} onPress={() => setActivePicker("time")} />}
              </View>
              {Platform.OS === "android" && activePicker === "time" ? (
                <DateTimePicker
                  value={parseLocalTime(form.dueTime)} mode="time" display="default"
                  presentation="dialog" accentColor={APP_COLORS.primary}
                  onValueChange={(_event, date) => { setForm((current) => ({ ...current, dueTime: getLocalTimeString(date) })); if (Platform.OS === "android") setActivePicker(null); }}
                  onDismiss={() => setActivePicker(null)}
                />
              ) : null}
              <Pressable style={rowStyle} onPress={() => setPriorityDialogVisible(true)} accessibilityRole="button">
                <MaterialCommunityIcons name="flag-outline" size={20} color={theme.colors.onSurface} />
                <Text style={{ flex: 1, marginLeft: 12, color: theme.colors.onSurface }}>{copy.priority}</Text>
                <MaterialCommunityIcons name="flag" size={16} color={PRIORITY_COLORS[form.priority]} />
                <Text style={{ marginHorizontal: 7, color: theme.colors.onSurfaceVariant }}>{copy[form.priority]}</Text>
                <MaterialCommunityIcons name="chevron-right" size={18} color={theme.colors.onSurfaceVariant} />
              </Pressable>
              <View style={rowStyle}>
                <MaterialCommunityIcons name="calendar-check-outline" size={20} color={theme.colors.onSurface} />
                <Text style={{ flex: 1, marginLeft: 12, color: theme.colors.onSurface }}>{copy.addToday}</Text>
                <Switch value={form.isToday} onValueChange={(isToday) => setForm((current) => ({ ...current, isToday }))} />
              </View>
              <View style={rowStyle}>
                <MaterialCommunityIcons name="star-outline" size={20} color={theme.colors.onSurface} />
                <Text style={{ flex: 1, marginLeft: 12, color: theme.colors.onSurface }}>{copy.important}</Text>
                <Switch value={form.isImportant} onValueChange={(isImportant) => setForm((current) => ({ ...current, isImportant }))} />
              </View>
            </ScrollView>
          )}
        </KeyboardAvoidingView>

        <Dialog visible={priorityDialogVisible} onDismiss={() => setPriorityDialogVisible(false)} style={DIALOG_SURFACE_STYLE}>
          <Dialog.Title>{copy.priority}</Dialog.Title>
          <Dialog.Content style={{ paddingTop: 0 }}>
            <RadioButton.Group onValueChange={(value) => setPriority(value as TodoPriority)} value={form.priority}>
              {(["low", "medium", "high"] as const).map((priority) => (
                <RadioButton.Item
                  key={priority}
                  value={priority}
                  label={copy[priority]}
                  position="leading"
                  color={PRIORITY_COLORS[priority]}
                  style={{ paddingHorizontal: 0 }}
                  labelStyle={{ flex: 1, textAlign: "left", color: theme.colors.onSurface, fontFamily: "Inter_500Medium" }}
                />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
        </Dialog>
        {Platform.OS === "ios" && activePicker ? (
          <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, backgroundColor: "rgba(15, 23, 42, 0.42)" }}>
            <Pressable
              style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
              accessibilityRole="button"
              accessibilityLabel={copy.cancel}
              onPress={() => setActivePicker(null)}
            />
            <Surface elevation={4} style={{ width: "100%", borderRadius: 16, paddingTop: 16, paddingBottom: 8, overflow: "hidden", backgroundColor: theme.colors.surface }}>
              <Text variant="titleMedium" style={{ paddingHorizontal: 20, paddingBottom: 8, fontFamily: "Inter_600SemiBold", color: theme.colors.onSurface }}>
                {activePicker === "date" ? copy.dueDate : copy.time}
              </Text>
              <DateTimePicker
                value={activePicker === "date" ? parseLocalDate(form.dueDate) : parseLocalTime(form.dueTime)}
                mode={activePicker}
                display={activePicker === "date" ? "inline" : "spinner"}
                accentColor={APP_COLORS.primary}
                onValueChange={(_event, date) => setForm((current) => activePicker === "date"
                  ? { ...current, dueDate: getLocalDateString(date) }
                  : { ...current, dueTime: getLocalTimeString(date) })}
              />
              <View style={{ alignItems: "flex-end", paddingHorizontal: 12, paddingTop: 4 }}>
                <Button onPress={() => setActivePicker(null)}>{copy.done}</Button>
              </View>
            </Surface>
          </View>
        ) : null}
        <Snackbar visible={Boolean(message)} onDismiss={() => setMessage("")}>{message}</Snackbar>
        {keyboardVisible ? (
          <Portal>
            <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: keyboardHeight, alignItems: "flex-end", paddingHorizontal: 16, paddingVertical: 4, backgroundColor: theme.colors.surface, borderTopWidth: 1, borderTopColor: theme.colors.outlineVariant }}>
              <Button icon="check" mode="text" onPress={Keyboard.dismiss}>{copy.done}</Button>
            </View>
          </Portal>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
