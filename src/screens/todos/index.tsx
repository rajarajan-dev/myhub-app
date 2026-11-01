import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { ActivityIndicator, Button, Card, FAB, IconButton, Menu, SegmentedButtons, Snackbar, Text, TextInput, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { getDataLayer, type ItemGroup, type Todo } from "@/data";
import { GroupFilterBar } from "@/screens/shared/GroupFilterBar";
import { filterByGroup } from "@/screens/shared/group-logic";
import { GroupNameLabel } from "@/screens/shared/GroupNameLabel";
import { getTodosCopy } from "@/localization/screens/todos";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { filterTodos, getLocalDateString, getTodoDescription, toggleTodoCompleted, toggleTodoImportant, type TodoFilter } from "./todos.logic";

export default function TodosScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getTodosCopy(settings.language);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [groups, setGroups] = useState<ItemGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null | undefined>(undefined);
  const [filter, setFilter] = useState<TodoFilter>("all");
  const [search, setSearch] = useState("");
  const [searchVisible, setSearchVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState("");

  const loadTodos = useCallback(async () => {
    try {
      const data = await getDataLayer();
      const [items, itemGroups] = await Promise.all([data.todos.list(), data.groups.list("todo")]);
      setTodos(items); setGroups(itemGroups);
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
    () => filterByGroup(filterTodos(todos, filter, search, getLocalDateString(new Date()), settings.showCompletedTodos), selectedGroupId),
    [todos, filter, search, settings.showCompletedTodos, selectedGroupId],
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
      <Card
        mode="contained"
        onPress={() => openDetail(item)}
        style={{ marginBottom: 10, backgroundColor: theme.colors.surface, borderRadius: 6 }}
      >
        <Card.Content style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12 }}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.isCompleted }}
            accessibilityLabel={item.isCompleted ? copy.markIncomplete : copy.markComplete}
            onPress={() => void handleToggleCompleted(item)}
            hitSlop={6}
            style={{ width: 42, height: 42, marginRight: 12, borderRadius: 10, backgroundColor: APP_COLORS.primaryLight, alignItems: "center", justifyContent: "center" }}
          >
            <MaterialCommunityIcons name={item.isCompleted ? "checkbox-marked-circle" : "checkbox-blank-circle-outline"} size={22} color={item.isCompleted ? APP_COLORS.primary : APP_COLORS.textPlaceholder} />
          </Pressable>
          <Pressable
            onPress={() => openDetail(item)}
            style={{ flex: 1 }}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}, ${item.description || copy.noContent}, ${detail}, ${copy[item.priority]}`}
          >
            <Text variant="titleSmall" numberOfLines={1} style={{ fontFamily: "Inter_600SemiBold", textDecorationLine: item.isCompleted ? "line-through" : "none" }}>
              {item.title}
            </Text>
            <Text numberOfLines={1} variant="bodySmall" style={{ marginTop: 3, color: theme.colors.onSurfaceVariant }}>
              {item.description || copy.noContent}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 3 }}>
              <MaterialCommunityIcons name="circle" size={6} color={indicatorColor} />
              <Text numberOfLines={1} variant="labelSmall" style={{ color: overdue ? APP_COLORS.overdue : theme.colors.onSurfaceVariant }}>{detail}</Text>
            </View>
            <GroupNameLabel groupId={item.groupId} groups={groups} />
          </Pressable>
          <IconButton
            icon={item.isImportant ? "star" : "star-outline"}
            iconColor={item.isImportant ? APP_COLORS.warning : APP_COLORS.textPlaceholder}
            size={20}
            accessibilityLabel={item.isImportant ? copy.removeImportance : copy.markImportant}
            onPress={() => void handleToggleImportant(item)}
          />
        </Card.Content>
      </Card>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "left", "right"]}>
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12 }}>
        <View style={{ minHeight: 42, flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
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
          style={{ marginBottom: 16 }}
        />
        <GroupFilterBar groups={groups} selectedGroupId={selectedGroupId} language={settings.language} onSelect={setSelectedGroupId}
          onCreate={async (name, color) => { await (await getDataLayer()).groups.create({ name, color, feature: "todo" }); await loadTodos(); }}
          onRename={async (id, name) => { await (await getDataLayer()).groups.update(id, { name }); await loadTodos(); }}
          onSetColor={async (id, color) => { await (await getDataLayer()).groups.update(id, { color }); await loadTodos(); }}
          onDelete={async (id) => { await (await getDataLayer()).groups.softDelete(id); if (selectedGroupId === id) setSelectedGroupId(undefined); await loadTodos(); }} />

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
      <FAB icon="plus" color={APP_COLORS.white} style={{ position: "absolute", right: 18, bottom: 16, backgroundColor: APP_COLORS.primary, borderRadius: 28 }} onPress={() => router.push({ pathname: "/todo/add", params: selectedGroupId ? { groupId: selectedGroupId } : {} })} accessibilityLabel={copy.addTodo} />
      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar("")} duration={2500}>{snackbar}</Snackbar>
    </SafeAreaView>
  );
}
