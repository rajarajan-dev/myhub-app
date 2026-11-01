import type { LinkRecord, Note, Todo } from "@/data";
import {
  createRecentItems,
  formatUpdatedAt,
  getDashboardCounts,
  getWelcomeMessage,
  parseGoogleDriveProfile,
} from "../dashboard.logic";

function makeTodo(overrides: Partial<Todo> = {}): Todo {
  return {
    id: "todo-1",
    title: "Call agent",
    description: null,
    dueDate: null,
    dueTime: null,
    priority: "medium",
    isCompleted: false,
    isToday: false,
    isImportant: false,
    groupId: null,
    createdAt: "2026-10-30T09:00:00.000Z",
    updatedAt: "2026-10-30T09:00:00.000Z",
    deletedAt: null,
    ...overrides,
  };
}

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: "note-1",
    title: "Project ideas",
    content: "Dark mode and widget support",
    isPinned: false,
    groupId: null,
    createdAt: "2026-10-30T09:00:00.000Z",
    updatedAt: "2026-10-30T09:00:00.000Z",
    deletedAt: null,
    ...overrides,
  };
}

function makeLink(overrides: Partial<LinkRecord> = {}): LinkRecord {
  return {
    id: "link-1",
    title: "React Native Docs",
    url: "https://reactnative.dev",
    description: null,
    isFavorite: false,
    groupId: null,
    createdAt: "2026-10-30T09:00:00.000Z",
    updatedAt: "2026-10-30T09:00:00.000Z",
    deletedAt: null,
    ...overrides,
  };
}

describe("Home dashboard logic", () => {
  it("counts visible SQLite records by feature", () => {
    expect(getDashboardCounts({
      todos: [makeTodo(), makeTodo({ id: "todo-2" })],
      notes: [makeNote()],
      links: [],
    })).toEqual({ todo: 2, note: 1, link: 0 });
  });

  it("builds recent rows across features in updated order with their feature destinations", () => {
    const items = createRecentItems({
      todos: [makeTodo({ updatedAt: "2026-10-30T09:00:00.000Z", groupId: "todo-work" })],
      notes: [makeNote({ updatedAt: "2026-10-31T10:00:00.000Z" })],
      links: [makeLink({ updatedAt: "2026-10-31T11:00:00.000Z" })],
    });

    expect(items.map((item) => item.type)).toEqual(["link", "note", "todo"]);
    expect(items[0]).toMatchObject({
      title: "React Native Docs",
      subtitle: "https://reactnative.dev",
      route: "/(tabs)/links",
    });
    expect(items[1]?.route).toBe("/(tabs)/notes");
    expect(items[2]?.route).toBe("/(tabs)/todos");
    expect(items[2]?.groupId).toBe("todo-work");
  });

  it("welcomes users by name when available and falls back when it is missing", () => {
    expect(getWelcomeMessage()).toBe("Welcome to MyHub 👋");
    expect(getWelcomeMessage(null)).toBe("Welcome to MyHub 👋");
    expect(getWelcomeMessage("   ")).toBe("Welcome to MyHub 👋");
    expect(getWelcomeMessage("  Rajarajan  ")).toBe("Welcome, Rajarajan 👋");
  });

  it("reads only a valid Google profile saved by the Drive connection flow", () => {
    expect(parseGoogleDriveProfile(JSON.stringify({ id: "google-id", name: "  Arun  ", email: "arun@example.com" }))).toEqual({
      id: "google-id", name: "Arun", email: "arun@example.com",
    });
    expect(parseGoogleDriveProfile(JSON.stringify({ id: "google-id", name: "", email: "arun@example.com" }))).toMatchObject({ name: null });
    expect(parseGoogleDriveProfile("not-json")).toBeNull();
    expect(parseGoogleDriveProfile(JSON.stringify({ name: "Unknown" }))).toBeNull();
  });

  it("formats recent update ages for the dashboard list", () => {
    const now = new Date("2026-10-31T12:00:00.000Z");
    expect(formatUpdatedAt("2026-10-31T11:59:00.000Z", now)).toBe("1 min ago");
    expect(formatUpdatedAt("2026-10-31T10:00:00.000Z", now)).toBe("2 hr ago");
    expect(formatUpdatedAt("2026-10-30T10:00:00.000Z", now)).toBe("1 day ago");
  });
});
