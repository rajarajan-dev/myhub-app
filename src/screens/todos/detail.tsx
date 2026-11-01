import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Button, Dialog, IconButton, Snackbar, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { DIALOG_SURFACE_STYLE } from "@/theme/paper";
import { getDataLayer, type ItemGroup, type Todo, type TodoPriority } from "@/data";
import { GroupNameLabel } from "@/screens/shared/GroupNameLabel";
import { getTodosCopy } from "@/localization/screens/todos";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { formatAppDate } from "@/settings/app-settings";
import { getLocalDateString, toggleTodoCompleted, toggleTodoImportant } from "./todos.logic";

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

export default function TodoDetailScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getTodosCopy(settings.language);
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const todoId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [todo, setTodo] = useState<Todo | null>(null);
  const [groups, setGroups] = useState<ItemGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [message, setMessage] = useState("");

  const loadTodo = useCallback(async () => {
    try {
      const data = await getDataLayer();
      const [item, itemGroups] = await Promise.all([todoId ? data.todos.getById(todoId) : null, data.groups.list("todo")]);
      setTodo(item);
      setGroups(itemGroups);
    } catch {
      setMessage(copy.loadError);
      setTodo(null);
    } finally {
      setLoading(false);
    }
  }, [copy.loadError, todoId]);

  useFocusEffect(useCallback(() => {
    void loadTodo();
  }, [loadTodo]));

  const handleComplete = async () => {
    if (!todo) return;
    try {
      await toggleTodoCompleted((await getDataLayer()).todos, todo);
      setTodo({ ...todo, isCompleted: !todo.isCompleted });
    } catch {
      setMessage(copy.completionError);
    }
  };

  const handleImportant = async () => {
    if (!todo) return;
    try {
      await toggleTodoImportant((await getDataLayer()).todos, todo);
      setTodo({ ...todo, isImportant: !todo.isImportant });
    } catch {
      setMessage(copy.importantError);
    }
  };

  const handleDelete = async () => {
    if (!todo) return;
    try {
      await (await getDataLayer()).todos.softDelete(todo.id);
      setDeleteVisible(false);
      if (router.canGoBack()) router.back();
      else router.replace("/(tabs)/todos");
    } catch {
      setMessage(copy.deleteError);
    }
  };

  const dateLabel = todo?.dueDate ? formatAppDate(todo.dueDate, settings.dateFormat, settings.language) : null;
  const dueToday = todo?.dueDate === getLocalDateString(new Date());
  const dueTime = todo?.dueTime ? formatTime(todo.dueTime, settings.language) : null;
  const chipStyle = { flexDirection: "row" as const, alignItems: "center" as const, gap: 6, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: theme.colors.surfaceVariant };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right", "bottom"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1 }}>
        <View style={{ height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 8 }}>
          <IconButton icon="arrow-left" accessibilityLabel={copy.cancel} onPress={() => router.back()} />
          <View style={{ flex: 1 }} />
          {todo ? <IconButton icon={todo.isImportant ? "star" : "star-outline"} iconColor={todo.isImportant ? APP_COLORS.warning : theme.colors.onSurfaceVariant} accessibilityLabel={todo.isImportant ? copy.removeImportance : copy.markImportant} onPress={() => void handleImportant()} /> : null}
          <IconButton icon="pencil-outline" accessibilityLabel={copy.editTodo} disabled={!todo} onPress={() => todo && router.push({ pathname: "/todo/add", params: { id: todo.id } })} />
          <IconButton icon="delete-outline" iconColor={APP_COLORS.highPriority} accessibilityLabel={copy.delete} disabled={!todo} onPress={() => setDeleteVisible(true)} />
        </View>

        {loading ? null : todo ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <IconButton
                icon={todo.isCompleted ? "checkbox-marked-circle" : "checkbox-blank-circle-outline"}
                iconColor={todo.isCompleted ? APP_COLORS.primary : APP_COLORS.textPlaceholder}
                size={25}
                accessibilityLabel={todo.isCompleted ? copy.markIncomplete : copy.markComplete}
                onPress={() => void handleComplete()}
              />
              <Text variant="titleLarge" style={{ flex: 1, fontFamily: "Inter_600SemiBold", color: theme.colors.onSurface, textDecorationLine: todo.isCompleted ? "line-through" : "none" }}>{todo.title}</Text>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 12, marginBottom: 20 }}>
              <View style={[chipStyle, { backgroundColor: `${PRIORITY_COLORS[todo.priority]}18` }]}>
                <MaterialCommunityIcons name="flag" size={14} color={PRIORITY_COLORS[todo.priority]} />
                <Text variant="labelMedium" style={{ color: PRIORITY_COLORS[todo.priority] }}>{copy[todo.priority]}</Text>
              </View>
              {dateLabel ? (
                <View style={chipStyle}>
                  <MaterialCommunityIcons name="calendar-blank-outline" size={14} color={theme.colors.onSurfaceVariant} />
                  <Text variant="labelMedium" style={{ color: theme.colors.onSurface }}>{dueToday ? copy.todayDescription : dateLabel}</Text>
                </View>
              ) : null}
              {dueTime ? (
                <View style={chipStyle}>
                  <MaterialCommunityIcons name="clock-outline" size={14} color={theme.colors.onSurfaceVariant} />
                  <Text variant="labelMedium" style={{ color: theme.colors.onSurface }}>{dueTime}</Text>
                </View>
              ) : null}
            </View>
            <GroupNameLabel groupId={todo.groupId} groups={groups} />

            <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, lineHeight: 23 }}>{todo.description || copy.noContent}</Text>

            <Button
              mode="contained-tonal"
              icon={todo.isCompleted ? "check-circle" : "check-circle-outline"}
              onPress={() => void handleComplete()}
              style={{ marginTop: 24, borderRadius: 10, backgroundColor: theme.colors.surfaceVariant }}
              textColor={theme.colors.onSurfaceVariant}
              contentStyle={{ height: 48 }}
            >
              {todo.isCompleted ? copy.markIncomplete : copy.markComplete}
            </Button>
          </View>
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}>{message || copy.loadError}</Text>
            <Button onPress={() => router.back()}>{copy.cancel}</Button>
          </View>
        )}

        <Dialog visible={deleteVisible} onDismiss={() => setDeleteVisible(false)} style={DIALOG_SURFACE_STYLE}>
          <Dialog.Title>{copy.deleteConfirmTitle}</Dialog.Title>
          <Dialog.Content><Text variant="bodyMedium">{copy.deleteConfirmation}</Text></Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteVisible(false)}>{copy.cancel}</Button>
            <Button textColor={APP_COLORS.highPriority} onPress={() => void handleDelete()}>{copy.confirmDelete}</Button>
          </Dialog.Actions>
        </Dialog>
        <Snackbar visible={Boolean(message)} onDismiss={() => setMessage("")}>{message}</Snackbar>
      </View>
    </SafeAreaView>
  );
}
