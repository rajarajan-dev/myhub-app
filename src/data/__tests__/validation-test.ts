import {
  DataValidationError,
  MAX_LINK_URL_LENGTH,
  MAX_NOTE_CONTENT_LENGTH,
  MAX_TODO_DESCRIPTION_LENGTH,
  getUtf8ByteLength,
  validateGroupInput,
  validateLinkInput,
  validateNoteInput,
  validateTodoInput,
} from "../validation";
import { DEFAULT_GROUP_COLOR } from "@/constants/groups";

describe("data model validation", () => {
  it("normalizes a todo and applies safe defaults", () => {
    expect(validateTodoInput({ title: "  Call the dentist  " })).toEqual({
      title: "Call the dentist",
      groupId: null,
      description: null,
      dueDate: null,
      dueTime: null,
      priority: "medium",
      isCompleted: false,
      isToday: false,
      isImportant: false,
    });
  });

  it("rejects blank titles, invalid priorities, and invalid due dates", () => {
    expect(() => validateTodoInput({ title: "   " })).toThrow(DataValidationError);
    expect(() => validateTodoInput({ title: "Task", priority: "urgent" as never })).toThrow(
      /Priority must be low, medium, or high/,
    );
    expect(() => validateTodoInput({ title: "Task", dueDate: "2026-02-30" })).toThrow(
      /Due date is invalid/,
    );
  });

  it("requires a date when a todo has a due time", () => {
    expect(() => validateTodoInput({ title: "Task", dueTime: "09:30" })).toThrow(
      /A due date is required/,
    );
  });

  it("preserves note content while trimming the title", () => {
    expect(
      validateNoteInput({ title: "  Project ideas  ", content: "  - idea\n" }),
    ).toEqual({
      title: "Project ideas",
      groupId: null,
      content: "  - idea\n",
      isPinned: false,
    });
  });

  it("accepts only HTTP and HTTPS links", () => {
    expect(validateLinkInput({ title: "Docs", url: " https://reactnative.dev " })).toEqual({
      title: "Docs",
      url: "https://reactnative.dev",
      groupId: null,
      description: null,
      isFavorite: false,
    });
    expect(() => validateLinkInput({ title: "Bad", url: "javascript:alert(1)" })).toThrow(
      /URL must start with http/,
    );
    expect(() => validateLinkInput({ title: "Bad", url: "not a URL" })).toThrow(
      /Enter a valid URL/,
    );
  });

  it("defaults new groups to the standard color and rejects colors outside the palette", () => {
    expect(validateGroupInput({ name: "Work", feature: "todo" })).toEqual({ name: "Work", feature: "todo", color: DEFAULT_GROUP_COLOR });
    expect(() => validateGroupInput({ name: "Work", feature: "todo", color: "#123456" as never })).toThrow("Group color is invalid");
  });

  it("counts UTF-8 bytes and enforces record field limits", () => {
    expect(getUtf8ByteLength("hello 😀")).toBe(10);
    expect(() => validateTodoInput({ title: "Task", description: "é".repeat(MAX_TODO_DESCRIPTION_LENGTH / 2 + 1) })).toThrow(/UTF-8 bytes/);
    expect(() => validateNoteInput({ title: "Note", content: "é".repeat(MAX_NOTE_CONTENT_LENGTH / 2 + 1) })).toThrow(/UTF-8 bytes/);
    expect(() => validateLinkInput({ title: "Link", url: `https://a.test/${"é".repeat(MAX_LINK_URL_LENGTH / 2)}` })).toThrow(/UTF-8 bytes/);
  });
});
