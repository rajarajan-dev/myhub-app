import {
  DataValidationError,
  MAX_LINK_URL_LENGTH,
  MAX_NOTE_CONTENT_LENGTH,
  MAX_TODO_DESCRIPTION_LENGTH,
  getUtf8ByteLength,
  validateLinkInput,
  validateNoteInput,
  validateTodoInput,
} from "../validation";

describe("data model validation", () => {
  it("normalizes a todo and applies safe defaults", () => {
    expect(validateTodoInput({ title: "  Call the dentist  " })).toEqual({
      title: "Call the dentist",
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
      content: "  - idea\n",
      isPinned: false,
    });
  });

  it("accepts only HTTP and HTTPS links", () => {
    expect(validateLinkInput({ title: "Docs", url: " https://reactnative.dev " })).toEqual({
      title: "Docs",
      url: "https://reactnative.dev",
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

  it("counts UTF-8 bytes and enforces record field limits", () => {
    expect(getUtf8ByteLength("hello 😀")).toBe(10);
    expect(() => validateTodoInput({ title: "Task", description: "é".repeat(MAX_TODO_DESCRIPTION_LENGTH / 2 + 1) })).toThrow(/UTF-8 bytes/);
    expect(() => validateNoteInput({ title: "Note", content: "é".repeat(MAX_NOTE_CONTENT_LENGTH / 2 + 1) })).toThrow(/UTF-8 bytes/);
    expect(() => validateLinkInput({ title: "Link", url: `https://a.test/${"é".repeat(MAX_LINK_URL_LENGTH / 2)}` })).toThrow(/UTF-8 bytes/);
  });
});
