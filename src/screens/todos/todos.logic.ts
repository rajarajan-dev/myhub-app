import type { CreateTodoInput, Todo, TodoPriority, UpdateTodoInput } from "@/data";
import { formatAppDate, type DateFormatPreference } from "@/settings/app-settings";
import { getTodosCopy } from "@/localization/screens/todos";

export type TodoFilter = "all" | "today" | "upcoming" | "completed";

export type TodoForm = {
  title: string;
  description: string;
  dueDate: string | null;
  dueTime: string | null;
  priority: TodoPriority;
  isToday: boolean;
  isImportant: boolean;
  groupId: string | null;
};

export type TodoCommands = {
  create(input: CreateTodoInput): Promise<Todo>;
  update(id: string, input: UpdateTodoInput): Promise<Todo | null>;
  softDelete(id: string): Promise<boolean>;
};

export const EMPTY_TODO_FORM: TodoForm = {
  title: "",
  description: "",
  dueDate: null,
  dueTime: null,
  priority: "medium",
  isToday: false,
  isImportant: false,
  groupId: null,
};

export function getTodoForm(todo?: Todo | null, defaultGroupId: string | null = null): TodoForm {
  if (!todo) return { ...EMPTY_TODO_FORM, groupId: defaultGroupId };
  return {
    title: todo.title,
    description: todo.description ?? "",
    dueDate: todo.dueDate,
    dueTime: todo.dueTime,
    priority: todo.priority,
    isToday: todo.isToday,
    isImportant: todo.isImportant,
    groupId: todo.groupId,
  };
}

export function getLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(value: string | null, fallback = new Date()): Date {
  if (!value) return fallback;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function getLocalTimeString(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function parseLocalTime(value: string | null, fallback = new Date()): Date {
  if (!value) return fallback;
  const [hours, minutes] = value.split(":").map(Number);
  const result = new Date(fallback);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

export function filterTodos(
  todos: readonly Todo[],
  filter: TodoFilter,
  search: string,
  today: string,
  showCompletedTodos = true,
): Todo[] {
  const query = search.trim().toLocaleLowerCase();
  return todos.filter((todo) => {
    if (filter === "completed" && !todo.isCompleted) return false;
    if (filter === "today" && (todo.isCompleted || !(todo.isToday || todo.dueDate === today))) return false;
    if (filter === "upcoming" && (todo.isCompleted || !todo.dueDate || todo.dueDate <= today)) return false;
    if (filter === "all" && !showCompletedTodos && todo.isCompleted) return false;
    if (!query) return true;
    return `${todo.title} ${todo.description ?? ""}`.toLocaleLowerCase().includes(query);
  });
}

export async function saveTodo(
  repository: TodoCommands,
  form: TodoForm,
  editingTodo?: Todo | null,
): Promise<"created" | "updated"> {
  const input: CreateTodoInput = {
    title: form.title,
    description: form.description,
    dueDate: form.dueDate,
    dueTime: form.dueTime,
    priority: form.priority,
    isToday: form.isToday,
    isImportant: form.isImportant,
    groupId: form.groupId,
  };
  if (editingTodo) {
    await repository.update(editingTodo.id, input);
    return "updated";
  }
  await repository.create(input);
  return "created";
}

export async function toggleTodoCompleted(repository: TodoCommands, todo: Todo): Promise<void> {
  await repository.update(todo.id, { isCompleted: !todo.isCompleted });
}

export async function toggleTodoImportant(repository: TodoCommands, todo: Todo): Promise<void> {
  await repository.update(todo.id, { isImportant: !todo.isImportant });
}

export async function deleteTodo(repository: TodoCommands, todo: Todo): Promise<boolean> {
  return repository.softDelete(todo.id);
}

export function getTodoDescription(
  todo: Todo,
  today = getLocalDateString(new Date()),
  dateFormat: DateFormatPreference = "system",
  language: "en" | "ta" | "hi" = "en",
): string {
  const copy = getTodosCopy(language);
  if (!todo.dueDate) return todo.isToday ? copy.today : copy.noDueDate;
  const tomorrowDate = parseLocalDate(today);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = getLocalDateString(tomorrowDate);
  let dateLabel = todo.dueDate;
  if (todo.dueDate === today) {
    dateLabel = copy.today;
  } else if (todo.dueDate === tomorrow) {
    dateLabel = copy.tomorrow;
  } else {
    dateLabel = formatAppDate(todo.dueDate, dateFormat, language);
  }

  let timeLabel = todo.dueTime;
  if (todo.dueTime) {
    const [hours, minutes] = todo.dueTime.split(":").map(Number);
    const locales = { en: "en-US", ta: "ta-IN", hi: "hi-IN" };
    timeLabel = new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(locales[language], {
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return timeLabel ? `${dateLabel} · ${timeLabel}` : dateLabel;
}
