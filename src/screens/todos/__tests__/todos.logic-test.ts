import type { CreateTodoInput, Todo, UpdateTodoInput } from "@/data";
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
  type TodoCommands,
} from "../todos.logic";

function makeTodo(overrides: Partial<Todo> = {}): Todo {
  return {
    id: "todo-1",
    title: "Buy birthday gift",
    description: "For Arjun",
    dueDate: "2026-10-31",
    dueTime: "18:00",
    priority: "high",
    isCompleted: false,
    isToday: true,
    isImportant: false,
    groupId: null,
    createdAt: "2026-10-30T09:00:00.000Z",
    updatedAt: "2026-10-30T09:00:00.000Z",
    deletedAt: null,
    ...overrides,
  };
}

function makeCommands(): jest.Mocked<TodoCommands> {
  return {
    create: jest.fn(async (_input: CreateTodoInput) => makeTodo()),
    update: jest.fn(async (_id: string, _input: UpdateTodoInput) => makeTodo()),
    softDelete: jest.fn(async (_id: string) => true),
  };
}

describe("Todos screen logic", () => {
  it("maps saved values to an edit form and returns defaults for a new todo", () => {
    expect(getTodoForm()).toEqual({
      title: "",
      description: "",
      dueDate: null,
      dueTime: null,
      priority: "medium",
      isToday: false,
      isImportant: false,
      groupId: null,
    });
    expect(getTodoForm(makeTodo())).toMatchObject({
      title: "Buy birthday gift",
      description: "For Arjun",
      dueDate: "2026-10-31",
      dueTime: "18:00",
      priority: "high",
      isToday: true,
      isImportant: false,
    });
  });

  it("filters all, today, upcoming, and completed todos and searches title and description", () => {
    const todos = [
      makeTodo(),
      makeTodo({ id: "upcoming", title: "Plan weekend trip", description: null, dueDate: "2026-11-03", isToday: false }),
      makeTodo({ id: "done", title: "Read book", description: null, isCompleted: true, dueDate: null, dueTime: null, isToday: false }),
      makeTodo({ id: "no-date", title: "Call agent", description: null, dueDate: null, dueTime: null, isToday: false }),
    ];

    expect(filterTodos(todos, "all", "", "2026-10-31")).toHaveLength(4);
    expect(filterTodos(todos, "today", "", "2026-10-31").map((todo) => todo.id)).toEqual(["todo-1"]);
    expect(filterTodos(todos, "upcoming", "", "2026-10-31").map((todo) => todo.id)).toEqual(["upcoming"]);
    expect(filterTodos(todos, "completed", "", "2026-10-31").map((todo) => todo.id)).toEqual(["done"]);
    expect(filterTodos(todos, "all", "ARJUN", "2026-10-31").map((todo) => todo.id)).toEqual(["todo-1"]);
  });

  it("can hide completed todos from the All filter while preserving the Completed filter", () => {
    const todos = [makeTodo({ id: "open" }), makeTodo({ id: "done", isCompleted: true })];
    expect(filterTodos(todos, "all", "", "2026-10-31", false).map((todo) => todo.id)).toEqual(["open"]);
    expect(filterTodos(todos, "completed", "", "2026-10-31", false).map((todo) => todo.id)).toEqual(["done"]);
  });

  it("saves new and edited todos with their form values", async () => {
    const commands = makeCommands();
    const form = {
      title: "Prepare demo",
      description: "Finish slides",
      dueDate: "2026-11-02",
      dueTime: "09:30",
      priority: "medium" as const,
      isToday: false,
      isImportant: true,
      groupId: null,
    };
    const existing = makeTodo();

    await expect(saveTodo(commands, form)).resolves.toBe("created");
    await expect(saveTodo(commands, form, existing)).resolves.toBe("updated");

    expect(commands.create).toHaveBeenCalledWith(form);
    expect(commands.update).toHaveBeenCalledWith(existing.id, form);
  });

  it("toggles completion and importance and soft-deletes by stable ID", async () => {
    const commands = makeCommands();
    const todo = makeTodo();

    await toggleTodoCompleted(commands, todo);
    await toggleTodoImportant(commands, todo);
    await expect(deleteTodo(commands, todo)).resolves.toBe(true);

    expect(commands.update).toHaveBeenNthCalledWith(1, todo.id, { isCompleted: true });
    expect(commands.update).toHaveBeenNthCalledWith(2, todo.id, { isImportant: true });
    expect(commands.softDelete).toHaveBeenCalledWith(todo.id);
  });

  it("converts dates and times using local calendar/time fields", () => {
    const date = new Date(2026, 10, 5, 17, 42);
    expect(getLocalDateString(date)).toBe("2026-11-05");
    expect(getLocalTimeString(date)).toBe("17:42");

    const parsedDate = parseLocalDate("2026-11-05");
    expect([parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate()]).toEqual([2026, 10, 5]);
    const parsedTime = parseLocalTime("09:30", date);
    expect([parsedTime.getHours(), parsedTime.getMinutes()]).toEqual([9, 30]);
  });

  it("shows due date and time together in the Todos list summary", () => {
    expect(getTodoDescription(makeTodo(), "2026-10-31", "system", "en")).toBe("Today · 6:00 PM");
    expect(getTodoDescription(makeTodo({ dueDate: "2026-11-01" }), "2026-10-31", "system", "en")).toBe("Tomorrow · 6:00 PM");
  });
});
