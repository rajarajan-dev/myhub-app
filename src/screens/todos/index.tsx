import { APP_COLORS } from "@/constants/app";
import { getDataLayer, type Todo, type TodoPriority } from "@/data";
import { DataValidationError } from "@/data/validation";
import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Checkbox,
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
import { formatAppDate } from "@/settings/app-settings";
import {
  deleteTodo,
  filterTodos,
  getLocalDateString,
  getLocalTimeString,
  getTodoDescription,
  getTodoForm,
  parseLocalDate,
  parseLocalTime,
  saveTodo,
  toggleTodoCompleted,
  toggleTodoImportant,
  type TodoFilter,
  type TodoForm,
} from "./todos.logic";

const PRIORITY_COLORS: Record<TodoPriority, string> = {
  low: APP_COLORS.success,
  medium: APP_COLORS.warning,
  high: APP_COLORS.highPriority,
};

function formatTime(value: string): string {
  const [hours, minutes] = value.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function isOverdue(todo: Todo): boolean {
  return Boolean(todo.dueDate && !todo.isCompleted && todo.dueDate < getLocalDateString(new Date()));
}

export default function TodosScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<TodoFilter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [detailTodo, setDetailTodo] = useState<Todo | null>(null);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [deleteConfirmationVisible, setDeleteConfirmationVisible] = useState(false);
  const [form, setForm] = useState<TodoForm>(() => getTodoForm());
  const [activePicker, setActivePicker] = useState<"date" | "time" | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState("");

  const loadTodos = useCallback(async () => {
    try {
      setTodos(await (await getDataLayer()).todos.list());
      setError("");
    } catch {
      setError("Todos could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadTodos);
  }, [loadTodos]);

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

  const visibleTodos = useMemo(
    () => filterTodos(todos, filter, search, getLocalDateString(new Date()), settings.showCompletedTodos),
    [todos, filter, search, settings.showCompletedTodos],
  );

  const openCreateForm = () => {
    setDetailTodo(null);
    setEditingTodo(null);
    setForm(getTodoForm());
    setActivePicker(null);
    setFormVisible(true);
  };

  const openEditForm = (todo: Todo) => {
    setDetailTodo(null);
    setEditingTodo(todo);
    setForm(getTodoForm(todo));
    setActivePicker(null);
    setFormVisible(true);
  };

  const dismissFormOrKeyboard = () => {
    if (keyboardVisible) {
      Keyboard.dismiss();
      return;
    }
    setActivePicker(null);
    setFormVisible(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const repository = (await getDataLayer()).todos;
      const result = await saveTodo(repository, form, editingTodo);
      setFormVisible(false);
      setActivePicker(null);
      setSnackbar(result === "updated" ? "Todo updated" : "Todo saved");
      await loadTodos();
    } catch (caughtError) {
      setSnackbar(
        caughtError instanceof DataValidationError
          ? caughtError.message
          : "The todo could not be saved. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCompleted = async (todo: Todo) => {
    try {
      await toggleTodoCompleted((await getDataLayer()).todos, todo);
      if (detailTodo?.id === todo.id) {
        setDetailTodo({ ...detailTodo, isCompleted: !todo.isCompleted });
      }
      await loadTodos();
    } catch {
      setSnackbar("Completion status could not be updated.");
    }
  };

  const handleToggleImportant = async (todo: Todo) => {
    try {
      await toggleTodoImportant((await getDataLayer()).todos, todo);
      if (detailTodo?.id === todo.id) {
        setDetailTodo({ ...detailTodo, isImportant: !todo.isImportant });
      }
      await loadTodos();
    } catch {
      setSnackbar("Important status could not be updated.");
    }
  };

  const handleDelete = async () => {
    if (!detailTodo) return;
    try {
      await deleteTodo((await getDataLayer()).todos, detailTodo);
      setDeleteConfirmationVisible(false);
      setDetailTodo(null);
      setSnackbar("Todo deleted");
      await loadTodos();
    } catch {
      setSnackbar("The todo could not be deleted.");
    }
  };

  const renderTodo = ({ item }: { item: Todo }) => {
    const overdue = isOverdue(item);
    return (
      <Card
        mode="contained"
        onPress={() => setDetailTodo(item)}
        style={{ marginBottom: 8, backgroundColor: theme.colors.surface, borderRadius: 6 }}
      >
        <Card.Content style={{ flexDirection: "row", alignItems: "center", paddingVertical: 8 }}>
          <Checkbox
            status={item.isCompleted ? "checked" : "unchecked"}
            onPress={() => void handleToggleCompleted(item)}
            color={APP_COLORS.primary}
          />
          <View style={{ flex: 1, marginLeft: 4 }}>
            <Text
              variant="titleSmall"
              numberOfLines={1}
              style={{
                fontFamily: "Inter_600SemiBold",
                color: theme.colors.onSurface,
                textDecorationLine: item.isCompleted ? "line-through" : "none",
              }}
            >
              {item.title}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 3 }}>
              <MaterialCommunityIcons
                name="circle"
                size={7}
                color={overdue ? APP_COLORS.overdue : PRIORITY_COLORS[item.priority]}
                style={{ marginRight: 5 }}
              />
              <Text variant="bodySmall" style={{ color: overdue ? APP_COLORS.overdue : theme.colors.onSurfaceVariant }}>
                {getTodoDescription(item, getLocalDateString(new Date()), settings.dateFormat)}
              </Text>
            </View>
          </View>
          <IconButton
            icon={item.isImportant ? "star" : "star-outline"}
            iconColor={item.isImportant ? APP_COLORS.warning : APP_COLORS.disabled}
            size={20}
            accessibilityLabel={item.isImportant ? "Remove importance" : "Mark important"}
            onPress={() => void handleToggleImportant(item)}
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
          Todos
        </Text>
        <TextInput
          mode="outlined"
          placeholder="Search todos"
          value={search}
          onChangeText={setSearch}
          left={<TextInput.Icon icon="magnify" />}
          style={{ marginBottom: 14, backgroundColor: theme.colors.surface }}
          accessibilityLabel="Search todos"
        />
        <SegmentedButtons
          value={filter}
          onValueChange={(value) => setFilter(value as TodoFilter)}
          density="small"
          buttons={[
            { value: "all", label: "All", labelStyle: { fontSize: 10, letterSpacing: -0.2 } },
            { value: "today", label: "Today", labelStyle: { fontSize: 10, letterSpacing: -0.2 } },
            { value: "upcoming", label: "Upcoming", labelStyle: { fontSize: 10, letterSpacing: -0.2 } },
            { value: "completed", label: "Completed", labelStyle: { fontSize: 10, letterSpacing: -0.3 } },
          ]}
          style={{ marginBottom: 14 }}
        />

        {loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator animating color={APP_COLORS.primary} />
          </View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}>
            <Text style={{ color: theme.colors.error, textAlign: "center" }}>{error}</Text>
            <Button onPress={() => { setLoading(true); void loadTodos(); }}>Retry</Button>
          </View>
        ) : visibleTodos.length ? (
          <FlatList
            data={visibleTodos}
            keyExtractor={(item) => item.id}
            renderItem={renderTodo}
            contentContainerStyle={{ paddingBottom: 92 }}
            keyboardShouldPersistTaps="handled"
          />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}>
            <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: APP_COLORS.primaryLight, alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
              <MaterialCommunityIcons name="checkbox-marked-outline" size={30} color={APP_COLORS.todos} />
            </View>
            <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold" }}>
              {search ? "No matching todos" : filter === "completed" ? "No completed todos" : "No todos yet"}
            </Text>
            <Text variant="bodyMedium" style={{ marginTop: 6, color: theme.colors.onSurfaceVariant, textAlign: "center" }}>
              {search ? "Try another search." : "Add a task to get started."}
            </Text>
          </View>
        )}
      </View>

      <FAB
        icon="plus"
        label="Add todo"
        color={APP_COLORS.white}
        style={{ position: "absolute", right: 20, bottom: 18, backgroundColor: APP_COLORS.primary }}
        onPress={openCreateForm}
        accessibilityLabel="Add todo"
      />

      <Dialog visible={formVisible} onDismiss={dismissFormOrKeyboard} style={{ borderRadius: 8 }}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Dialog.Title>{editingTodo ? "Edit Todo" : "Add Todo"}</Dialog.Title>
          <Dialog.Content>
            <ScrollView style={{ maxHeight: 480 }} keyboardShouldPersistTaps="handled">
              <TextInput
                label="Title"
                mode="outlined"
                value={form.title}
                onChangeText={(title) => setForm((current) => ({ ...current, title }))}
                autoCapitalize="sentences"
                returnKeyType="done"
                submitBehavior="blurAndSubmit"
                onSubmitEditing={Keyboard.dismiss}
                style={{ marginBottom: 12, backgroundColor: theme.colors.surface }}
              />
              <TextInput
                label="Description (optional)"
                mode="outlined"
                value={form.description}
                onChangeText={(description) => setForm((current) => ({ ...current, description }))}
                multiline
                numberOfLines={3}
                style={{ marginBottom: 14, backgroundColor: theme.colors.surface }}
              />

              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button
                  mode="outlined"
                  icon="calendar"
                  onPress={() => setActivePicker(activePicker === "date" ? null : "date")}
                  style={{ flex: 1, borderRadius: 6 }}
                >
                  {form.dueDate ? formatAppDate(form.dueDate, settings.dateFormat) : "Due date"}
                </Button>
                <Button
                  mode="outlined"
                  icon="clock-outline"
                  disabled={!form.dueDate}
                  onPress={() => setActivePicker(activePicker === "time" ? null : "time")}
                  style={{ flex: 1, borderRadius: 6 }}
                >
                  {form.dueTime ? formatTime(form.dueTime) : "Time"}
                </Button>
              </View>
              {form.dueDate || form.dueTime ? (
                <Button
                  compact
                  onPress={() => setForm((current) => ({ ...current, dueDate: null, dueTime: null }))}
                  style={{ alignSelf: "flex-start", marginTop: 2 }}
                >
                  Clear due date and time
                </Button>
              ) : null}
              {activePicker === "date" ? (
                <DateTimePicker
                  value={parseLocalDate(form.dueDate)}
                  mode="date"
                  display={Platform.OS === "ios" ? "compact" : "default"}
                  presentation={Platform.OS === "android" ? "dialog" : "inline"}
                  accentColor={APP_COLORS.primary}
                  onValueChange={(_event, date) => {
                    setForm((current) => ({
                      ...current,
                      dueDate: getLocalDateString(date),
                      dueTime: current.dueTime,
                    }));
                    if (Platform.OS === "android") setActivePicker(null);
                  }}
                  onDismiss={() => setActivePicker(null)}
                />
              ) : null}
              {activePicker === "time" ? (
                <DateTimePicker
                  value={parseLocalTime(form.dueTime)}
                  mode="time"
                  display={Platform.OS === "ios" ? "compact" : "default"}
                  presentation={Platform.OS === "android" ? "dialog" : "inline"}
                  accentColor={APP_COLORS.primary}
                  onValueChange={(_event, date) => {
                    setForm((current) => ({ ...current, dueTime: getLocalTimeString(date) }));
                    if (Platform.OS === "android") setActivePicker(null);
                  }}
                  onDismiss={() => setActivePicker(null)}
                />
              ) : null}

              <Text variant="labelLarge" style={{ marginTop: 16, marginBottom: 8 }}>
                Priority
              </Text>
              <SegmentedButtons
                value={form.priority}
                onValueChange={(value) => setForm((current) => ({ ...current, priority: value as TodoPriority }))}
                buttons={[
                  { value: "low", label: "Low" },
                  { value: "medium", label: "Medium" },
                  { value: "high", label: "High" },
                ]}
                density="small"
              />
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                <Text variant="bodyMedium">Add to Today</Text>
                <Switch value={form.isToday} onValueChange={(isToday) => setForm((current) => ({ ...current, isToday }))} />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text variant="bodyMedium">Mark as Important</Text>
                <Switch value={form.isImportant} onValueChange={(isImportant) => setForm((current) => ({ ...current, isImportant }))} />
              </View>
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setFormVisible(false)}>Cancel</Button>
            <Button mode="contained" onPress={() => void handleSave()} loading={saving} disabled={saving}>
              Save
            </Button>
          </Dialog.Actions>
        </KeyboardAvoidingView>
      </Dialog>

      <Dialog visible={Boolean(detailTodo)} onDismiss={() => setDetailTodo(null)} style={{ borderRadius: 8 }}>
        {detailTodo ? (
          <View>
            <Dialog.Title>{detailTodo.title}</Dialog.Title>
            <Dialog.Content>
              <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                <Text variant="labelMedium" style={{ color: PRIORITY_COLORS[detailTodo.priority] }}>
                  {detailTodo.priority.toUpperCase()} PRIORITY
                </Text>
                {detailTodo.dueDate ? <Text variant="bodySmall">{formatAppDate(detailTodo.dueDate, settings.dateFormat)}{detailTodo.dueTime ? ` · ${formatTime(detailTodo.dueTime)}` : ""}</Text> : null}
              </View>
              {detailTodo.description ? <Text variant="bodyMedium">{detailTodo.description}</Text> : null}
              <Button
                mode="outlined"
                icon={detailTodo.isCompleted ? "check-circle" : "circle-outline"}
                onPress={() => void handleToggleCompleted(detailTodo)}
                style={{ marginTop: 18, borderRadius: 6 }}
              >
                {detailTodo.isCompleted ? "Mark as not completed" : "Mark as completed"}
              </Button>
            </Dialog.Content>
            <Dialog.Actions>
              <IconButton
                icon={detailTodo.isImportant ? "star" : "star-outline"}
                iconColor={APP_COLORS.warning}
                accessibilityLabel={detailTodo.isImportant ? "Remove importance" : "Mark important"}
                onPress={() => void handleToggleImportant(detailTodo)}
              />
              <IconButton icon="delete-outline" iconColor={APP_COLORS.highPriority} accessibilityLabel="Delete todo" onPress={() => setDeleteConfirmationVisible(true)} />
              <Button onPress={() => openEditForm(detailTodo)}>Edit</Button>
            </Dialog.Actions>
          </View>
        ) : null}
      </Dialog>

      <Dialog visible={deleteConfirmationVisible} onDismiss={() => setDeleteConfirmationVisible(false)} style={{ borderRadius: 8 }}>
        <Dialog.Title>Delete todo?</Dialog.Title>
        <Dialog.Content><Text variant="bodyMedium">This todo will be removed from your list.</Text></Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setDeleteConfirmationVisible(false)}>Cancel</Button>
          <Button textColor={APP_COLORS.highPriority} onPress={() => void handleDelete()}>Delete</Button>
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
            <Button icon="check" mode="text" onPress={Keyboard.dismiss}>Done</Button>
          </View>
        </Portal>
      ) : null}
    </SafeAreaView>
  );
}
