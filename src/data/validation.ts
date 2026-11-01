import type {
  CreateLinkInput,
  CreateNoteInput,
  CreateTodoInput,
  CreateGroupInput,
  GroupFeature,
  TodoPriority,
} from "./models";
import { DEFAULT_GROUP_COLOR, isGroupColor } from "@/constants/groups";

const MAX_TITLE_LENGTH = 300;
export const MAX_TODO_DESCRIPTION_LENGTH = 10_000;
export const MAX_NOTE_CONTENT_LENGTH = 100_000;
export const MAX_LINK_URL_LENGTH = 8_192;

export function getUtf8ByteLength(value: string): number {
  let bytes = 0;
  for (const character of value) {
    const codePoint = character.codePointAt(0)!;
    bytes += codePoint <= 0x7f ? 1 : codePoint <= 0x7ff ? 2 : codePoint <= 0xffff ? 3 : 4;
  }
  return bytes;
}

export class DataValidationError extends Error {
  constructor(
    message: string,
    readonly field: string,
  ) {
    super(message);
    this.name = "DataValidationError";
  }
}

export function validateRecordId(id: string): string {
  if (typeof id !== "string" || id.trim().length === 0) {
    throw new DataValidationError("A record ID is required.", "id");
  }
  return id;
}

function validateGroupId(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value !== "string" || !value.trim() || value.length > 200) {
    throw new DataValidationError("The selected group is invalid.", "groupId");
  }
  return value;
}

export function validateGroupInput(input: CreateGroupInput): Required<CreateGroupInput> {
  const name = validateTitle(input.name);
  if (input.feature !== "todo" && input.feature !== "note" && input.feature !== "link") {
    throw new DataValidationError("Group feature is invalid.", "feature");
  }
  const color = input.color ?? DEFAULT_GROUP_COLOR;
  if (!isGroupColor(color)) throw new DataValidationError("Group color is invalid.", "color");
  return { name, feature: input.feature as GroupFeature, color };
}

function validateTitle(value: unknown): string {
  if (typeof value !== "string") {
    throw new DataValidationError("A title is required.", "title");
  }

  const title = value.trim();
  if (!title) throw new DataValidationError("A title is required.", "title");
  if (title.length > MAX_TITLE_LENGTH) {
    throw new DataValidationError(
      `A title must be ${MAX_TITLE_LENGTH} characters or fewer.`,
      "title",
    );
  }

  return title;
}

function validateOptionalText(
  value: unknown,
  field: string,
  maxBytes?: number,
): string | null {
  if (value == null) return null;
  if (typeof value !== "string") {
    throw new DataValidationError(`${field} must be text.`, field);
  }

  const text = value.trim();
  if (maxBytes !== undefined && getUtf8ByteLength(text) > maxBytes) {
    throw new DataValidationError(`${field} must be ${maxBytes} UTF-8 bytes or fewer.`, field);
  }
  return text.length > 0 ? text : null;
}

function validateBoolean(value: unknown, field: string, fallback: boolean) {
  if (value === undefined) return fallback;
  if (typeof value !== "boolean") {
    throw new DataValidationError(`${field} must be true or false.`, field);
  }
  return value;
}

function validateDueDate(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new DataValidationError("Due date must use YYYY-MM-DD format.", "dueDate");
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new DataValidationError("Due date is invalid.", "dueDate");
  }

  return value;
}

function validateDueTime(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new DataValidationError("Due time must use HH:mm format.", "dueTime");
  }
  return value;
}

export function isTodoPriority(value: unknown): value is TodoPriority {
  return value === "low" || value === "medium" || value === "high";
}

export function validateTodoInput(input: CreateTodoInput): Required<CreateTodoInput> {
  const dueDate = validateDueDate(input.dueDate);
  const dueTime = validateDueTime(input.dueTime);
  if (dueTime && !dueDate) {
    throw new DataValidationError("A due date is required when a due time is set.", "dueTime");
  }

  const priority = input.priority ?? "medium";
  if (!isTodoPriority(priority)) {
    throw new DataValidationError("Priority must be low, medium, or high.", "priority");
  }

  return {
    title: validateTitle(input.title),
    description: validateOptionalText(input.description, "description", MAX_TODO_DESCRIPTION_LENGTH),
    dueDate,
    dueTime,
    priority,
    isCompleted: validateBoolean(input.isCompleted, "isCompleted", false),
    isToday: validateBoolean(input.isToday, "isToday", false),
    isImportant: validateBoolean(input.isImportant, "isImportant", false),
    groupId: validateGroupId(input.groupId),
  };
}

export function validateNoteInput(input: CreateNoteInput): Required<CreateNoteInput> {
  if (input.content !== undefined && typeof input.content !== "string") {
    throw new DataValidationError("Note content must be text.", "content");
  }
  const content = input.content ?? "";
  if (getUtf8ByteLength(content) > MAX_NOTE_CONTENT_LENGTH) {
    throw new DataValidationError(`Note content must be ${MAX_NOTE_CONTENT_LENGTH} UTF-8 bytes or fewer.`, "content");
  }

  return {
    title: validateTitle(input.title),
    content,
    isPinned: validateBoolean(input.isPinned, "isPinned", false),
    groupId: validateGroupId(input.groupId),
  };
}

export function validateLinkInput(input: CreateLinkInput): Required<CreateLinkInput> {
  const url = typeof input.url === "string" ? input.url.trim() : "";
  if (!url) throw new DataValidationError("A URL is required.", "url");
  if (getUtf8ByteLength(url) > MAX_LINK_URL_LENGTH) {
    throw new DataValidationError(`A URL must be ${MAX_LINK_URL_LENGTH} UTF-8 bytes or fewer.`, "url");
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new DataValidationError("Enter a valid URL.", "url");
  }
  if ((parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") || !parsedUrl.hostname) {
    throw new DataValidationError("URL must start with http:// or https://.", "url");
  }

  return {
    title: validateTitle(input.title),
    url,
    description: validateOptionalText(input.description, "description"),
    isFavorite: validateBoolean(input.isFavorite, "isFavorite", false),
    groupId: validateGroupId(input.groupId),
  };
}
