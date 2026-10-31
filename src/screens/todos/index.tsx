import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { ActivityIndicator, Button, FAB, IconButton, Menu, SegmentedButtons, Snackbar, Text, TextInput, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { getDataLayer, type Todo } from "@/data";
import { getTodosCopy } from "@/localization/screens/todos";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { filterTodos, getLocalDateString, getTodoDescription, toggleTodoCompleted, toggleTodoImportant, type TodoFilter } from "./todos.logic";

export default function TodosScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getTodosCopy(settings.language);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<TodoFilter>("all");
  const [search, setSearch] = useState("");
  const [searchVisible, setSearchVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState("");

  const loadTodos = useCallback(async () => {
    try {
      setTodos(await (await getDataLayer()).todos.list());
      setError("");
    } catch {
      setError(copy.loadError);
    } finally {
      setLoading(false);
    }
  }, [copy.loadError]);

  useFocusEffect(useCallback(() => {
    void loadTodos();
  }, [loadTodos]));

  const visibleTodos = useMemo(
    () => filterTodos(todos, filter, search, getLocalDateString(new Date()), settings.showCompletedTodos),
    [todos, filter, search, settings.showCompletedTodos],
  );

  const openDetail = (todo: Todo) => router.push({ pathname: "/todo/[id]", params: { id: todo.id } });

  const handleToggleCompleted = async (todo: Todo) => {
    try {
      await toggleTodoCompleted((await getDataLayer()).todos, todo);
      await loadTodos();
    } catch {
      setSnackbar(copy.completionError);
    }
  };

  const handleToggleImportant = async (todo: Todo) => {
    try {
      await toggleTodoImportant((await getDataLayer()).todos, todo);
      await loadTodos();
    } catch {
      setSnackbar(copy.importantError);
    }
  };

  const renderTodo = ({ item }: { item: Todo }) => {
    const overdue = Boolean(item.dueDate && !item.isCompleted && item.dueDate < getLocalDateString(new Date()));
    const detail = getTodoDescription(item, getLocalDateString(new Date()), settings.dateFormat, settings.language);
    const indicatorColor = overdue ? APP_COLORS.overdue : item.priority === "high" ? APP_COLORS.highPriority : item.priority === "medium" ? APP_COLORS.warning : APP_COLORS.success;
    return (
      <View style={{ flexDirection: "row", alignItems: "center", minHeight: 56, borderBottomWidth: 1, borderBottomColor: theme.colors.outlineVariant }}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.isCompleted }}
          accessibilityLabel={item.isCompleted ? copy.markIncomplete : copy.markComplete}
          onPress={() => void handleToggleCompleted(item)}
          hitSlop={6}
          style={{ width: 38, alignItems: "flex-start", justifyContent: "center" }}
        >
          <MaterialCommunityIcons name={item.isCompleted ? "checkbox-marked-circle" : "checkbox-blank-circle-outline"} size={22} color={item.isCompleted ? APP_COLORS.primary : APP_COLORS.textPlaceholder} />
        </Pressable>
        <Pressable onPress={() => openDetail(item)} style={{ flex: 1, paddingVertical: 9 }} accessibilityRole="button" accessibilityLabel={`${item.title}, ${detail}`}>
          <Text numberOfLines={1} style={{ fontFamily: "Inter_500Medium", color: theme.colors.onSurface, textDecorationLine: item.isCompleted ? "line-through" : "none" }}>
            {item.title}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 }}>
            <MaterialCommunityIcons name="circle" size={6} color={indicatorColor} />
            <Text numberOfLines={1} variant="bodySmall" style={{ color: overdue ? APP_COLORS.overdue : theme.colors.onSurfaceVariant }}>{detail}</Text>
          </View>
        </Pressable>
        <IconButton
          icon={item.isImportant ? "star" : "star-outline"}
          iconColor={item.isImportant ? APP_COLORS.warning : APP_COLORS.disabled}
          size={20}
          accessibilityLabel={item.isImportant ? copy.removeImportance : copy.markImportant}
          onPress={() => void handleToggleImportant(item)}
        />
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <View style={{ flex: 1, paddingHorizontal: 22, paddingTop: 8 }}>
        <View style={{ minHeight: 42, flexDirection: "row", alignItems: "center" }}>
          <Text variant="headlineSmall" style={{ flex: 1, fontFamily: "Inter_700Bold", color: theme.colors.onSurface }}>{copy.title}</Text>
          <IconButton icon={searchVisible ? "close" : "magnify"} size={21} accessibilityLabel={copy.search} onPress={() => { setSearchVisible((visible) => !visible); setSearch(""); }} />
          <Menu
            visible={menuVisible}
            onDismiss={() => setMenuVisible(false)}
            anchor={<IconButton icon="dots-horizontal" size={21} accessibilityLabel={copy.moreOptions} onPress={() => setMenuVisible(true)} />}
          >
            <Menu.Item leadingIcon="refresh" title={copy.refresh} onPress={() => { setMenuVisible(false); setLoading(true); void loadTodos(); }} />
          </Menu>
        </View>
        {searchVisible ? (
          <TextInput
            mode="outlined"
            placeholder={copy.search}
            value={search}
            onChangeText={setSearch}
            left={<TextInput.Icon icon="magnify" />}
            style={{ marginBottom: 10, backgroundColor: theme.colors.surface }}
            accessibilityLabel={copy.search}
          />
        ) : null}
        <SegmentedButtons
          value={filter}
          onValueChange={(value) => setFilter(value as TodoFilter)}
          density="small"
          buttons={[
            { value: "all", label: copy.all, labelStyle: { fontSize: 11, letterSpacing: -0.2 } },
            { value: "today", label: copy.today, labelStyle: { fontSize: 11, letterSpacing: -0.2 } },
            { value: "upcoming", label: copy.upcoming, labelStyle: { fontSize: 11, letterSpacing: -0.2 } },
            { value: "completed", label: copy.completed, labelStyle: { fontSize: 10, letterSpacing: -0.3 } },
          ]}
          style={{ marginBottom: 8 }}
        />

        {loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator animating color={APP_COLORS.primary} /></View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}>
            <Text style={{ color: theme.colors.error, textAlign: "center" }}>{error}</Text>
            <Button onPress={() => { setLoading(true); void loadTodos(); }}>{copy.retry}</Button>
          </View>
        ) : visibleTodos.length ? (
          <FlatList
            data={visibleTodos}
            keyExtractor={(item) => item.id}
            renderItem={renderTodo}
            contentContainerStyle={{ paddingBottom: 96 }}
            keyboardShouldPersistTaps="handled"
          />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}>
            <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: APP_COLORS.primaryLight, alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
              <MaterialCommunityIcons name="checkbox-marked-outline" size={30} color={APP_COLORS.todos} />
            </View>
            <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold" }}>{search ? copy.noMatch : filter === "completed" ? copy.noCompleted : copy.empty}</Text>
            <Text variant="bodyMedium" style={{ marginTop: 6, color: theme.colors.onSurfaceVariant, textAlign: "center" }}>{search ? copy.trySearch : copy.emptyDescription}</Text>
          </View>
        )}
      </View>
      <FAB icon="plus" color={APP_COLORS.white} style={{ position: "absolute", right: 18, bottom: 16, backgroundColor: APP_COLORS.primary, borderRadius: 28 }} onPress={() => router.push("/todo/add")} accessibilityLabel={copy.addTodo} />
      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar("")} duration={2500}>{snackbar}</Snackbar>
    </SafeAreaView>
  );
}
