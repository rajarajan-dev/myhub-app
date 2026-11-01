import type { ItemGroup, LinkRecord, Note, Todo, TodoPriority } from "../models";
import { DataValidationError, getUtf8ByteLength, validateLinkInput, validateNoteInput, validateTodoInput } from "../validation";
import { DEFAULT_GROUP_COLOR, isGroupColor } from "@/constants/groups";

export const BACKUP_FORMAT = "myhub-data-backup";
export const BACKUP_FORMAT_VERSION = 1;
export const MAX_BACKUP_BYTES = 50 * 1024 * 1024;
export const MAX_RECORDS_PER_COLLECTION = 100_000;

export type BackupCounts = { todos: number; notes: number; links: number };

export type MyHubBackup = {
  format: typeof BACKUP_FORMAT;
  formatVersion: typeof BACKUP_FORMAT_VERSION;
  schemaVersion: number;
  dataRevision: number;
  appVersion: string;
  exportedAt: string;
  data: { todos: Todo[]; notes: Note[]; links: LinkRecord[]; groups: ItemGroup[] };
};

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupValidationError";
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTimestamp(value: unknown): value is string {
  return typeof value === "string"
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)
    && Number.isFinite(Date.parse(value));
}

function requireIdentity(record: Record<string, unknown>) {
  if (typeof record.id !== "string" || !record.id.trim() || record.id.length > 200) {
    throw new BackupValidationError("A backup record has an invalid ID.");
  }
  if (!isTimestamp(record.createdAt) || !isTimestamp(record.updatedAt)) {
    throw new BackupValidationError("A backup record has an invalid timestamp.");
  }
  if (record.deletedAt !== null && !isTimestamp(record.deletedAt)) {
    throw new BackupValidationError("A backup record has an invalid deletion timestamp.");
  }
}

function requireArray(value: unknown, collection: string): unknown[] {
  if (!Array.isArray(value) || value.length > MAX_RECORDS_PER_COLLECTION) {
    throw new BackupValidationError(`The ${collection} collection is invalid or too large.`);
  }
  return value;
}

function validateTodo(value: unknown): Todo {
  if (!isObject(value)) throw new BackupValidationError("A todo record is invalid.");
  requireIdentity(value);
  if (typeof value.isCompleted !== "boolean" || typeof value.isToday !== "boolean" || typeof value.isImportant !== "boolean") {
    throw new BackupValidationError("A todo contains invalid status values.");
  }
  if (value.priority !== "low" && value.priority !== "medium" && value.priority !== "high") {
    throw new BackupValidationError("A todo has an unsupported priority.");
  }
  try {
    const normalized = validateTodoInput({
      title: value.title as string,
      description: value.description as string | null,
      dueDate: value.dueDate as string | null,
      dueTime: value.dueTime as string | null,
      priority: value.priority as TodoPriority,
      isCompleted: value.isCompleted,
      isToday: value.isToday,
      isImportant: value.isImportant,
    });
    return { id: value.id as string, ...normalized, groupId: value.groupId == null ? null : requireGroupId(value.groupId), createdAt: value.createdAt as string, updatedAt: value.updatedAt as string, deletedAt: value.deletedAt as string | null };
  } catch (error) {
    if (error instanceof DataValidationError) throw new BackupValidationError("A todo contains invalid data.");
    throw error;
  }
}

function validateNote(value: unknown): Note {
  if (!isObject(value)) throw new BackupValidationError("A note record is invalid.");
  requireIdentity(value);
  if (typeof value.isPinned !== "boolean") throw new BackupValidationError("A note has an invalid pin state.");
  try {
    const normalized = validateNoteInput({ title: value.title as string, content: value.content as string, isPinned: value.isPinned });
    return { id: value.id as string, ...normalized, groupId: value.groupId == null ? null : requireGroupId(value.groupId), createdAt: value.createdAt as string, updatedAt: value.updatedAt as string, deletedAt: value.deletedAt as string | null };
  } catch (error) {
    if (error instanceof DataValidationError) throw new BackupValidationError("A note contains invalid data.");
    throw error;
  }
}

function validateLink(value: unknown): LinkRecord {
  if (!isObject(value)) throw new BackupValidationError("A link record is invalid.");
  requireIdentity(value);
  if (typeof value.isFavorite !== "boolean") throw new BackupValidationError("A link has an invalid favorite state.");
  try {
    const normalized = validateLinkInput({ title: value.title as string, url: value.url as string, description: value.description as string | null, isFavorite: value.isFavorite });
    return { id: value.id as string, ...normalized, groupId: value.groupId == null ? null : requireGroupId(value.groupId), createdAt: value.createdAt as string, updatedAt: value.updatedAt as string, deletedAt: value.deletedAt as string | null };
  } catch (error) {
    if (error instanceof DataValidationError) throw new BackupValidationError("A link contains invalid data.");
    throw error;
  }
}

function requireGroupId(value: unknown): string {
  if (typeof value !== "string" || !value.trim() || value.length > 200) {
    throw new BackupValidationError("An item contains an invalid group ID.");
  }
  return value;
}

function validateGroup(value: unknown): ItemGroup {
  if (!isObject(value)) throw new BackupValidationError("A group record is invalid.");
  requireIdentity(value);
  if (typeof value.name !== "string" || !value.name.trim() || value.name.length > 300) {
    throw new BackupValidationError("A group has an invalid name.");
  }
  if (value.feature !== "todo" && value.feature !== "note" && value.feature !== "link") {
    throw new BackupValidationError("A group has an unsupported feature.");
  }
  const color = value.color ?? DEFAULT_GROUP_COLOR;
  if (!isGroupColor(color)) throw new BackupValidationError("A group has an unsupported color.");
  return {
    id: value.id as string,
    name: value.name.trim(),
    color,
    feature: value.feature,
    createdAt: value.createdAt as string,
    updatedAt: value.updatedAt as string,
    deletedAt: value.deletedAt as string | null,
  };
}

export function validateBackup(value: unknown): MyHubBackup {
  if (!isObject(value) || value.format !== BACKUP_FORMAT) {
    throw new BackupValidationError("This file is not a MyHub backup.");
  }
  if (value.formatVersion !== BACKUP_FORMAT_VERSION) {
    throw new BackupValidationError("This backup format version is not supported by this app.");
  }
  if (!Number.isInteger(value.schemaVersion) || (value.schemaVersion as number) < 1 || !Number.isSafeInteger(value.dataRevision) || (value.dataRevision as number) < 0) {
    throw new BackupValidationError("The backup has an invalid database version.");
  }
  if (typeof value.appVersion !== "string" || !isTimestamp(value.exportedAt) || !isObject(value.data)) {
    throw new BackupValidationError("The backup metadata or data is invalid.");
  }

  const todos = requireArray(value.data.todos, "todos").map(validateTodo);
  const notes = requireArray(value.data.notes, "notes").map(validateNote);
  const links = requireArray(value.data.links, "links").map(validateLink);
  const groups = (value.data.groups === undefined ? [] : requireArray(value.data.groups, "groups")).map(validateGroup);
  const groupFeatures = new Map(groups.map((group) => [group.id, group.feature]));
  const groupIds = new Set<string>();
  const activeGroupNames = new Set<string>();
  for (const group of groups) {
    if (groupIds.has(group.id)) throw new BackupValidationError("The backup contains duplicate group IDs.");
    groupIds.add(group.id);
    if (group.deletedAt === null) {
      const key = `${group.feature}:${group.name.toLocaleLowerCase()}`;
      if (activeGroupNames.has(key)) throw new BackupValidationError("The backup contains duplicate active group names.");
      activeGroupNames.add(key);
    }
  }
  for (const [feature, records] of [["todo", todos], ["note", notes], ["link", links]] as const) {
    for (const record of records) {
      if (record.groupId && groupFeatures.get(record.groupId) !== feature) {
        throw new BackupValidationError("An item refers to a missing or incompatible group.");
      }
    }
  }
  for (const records of [todos, notes, links]) {
    const ids = new Set<string>();
    for (const record of records) {
      if (ids.has(record.id)) throw new BackupValidationError("The backup contains duplicate record IDs.");
      ids.add(record.id);
    }
  }

  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: value.schemaVersion as number,
    dataRevision: value.dataRevision as number,
    appVersion: value.appVersion,
    exportedAt: value.exportedAt,
    data: { todos, notes, links, groups },
  };
}

export function parseBackup(json: string): MyHubBackup {
  if (getUtf8ByteLength(json) > MAX_BACKUP_BYTES) {
    throw new BackupValidationError("This backup is too large to import safely.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    throw new BackupValidationError("This file is not valid JSON.");
  }
  return validateBackup(parsed);
}

export function getBackupCounts(backup: Pick<MyHubBackup, "data">): BackupCounts {
  return {
    todos: backup.data.todos.length,
    notes: backup.data.notes.length,
    links: backup.data.links.length,
  };
}

export function serializeBackup(backup: MyHubBackup): string {
  const json = JSON.stringify(validateBackup(backup), null, 2);
  if (getUtf8ByteLength(json) > MAX_BACKUP_BYTES) {
    throw new BackupValidationError("This backup is too large to export or store in Google Drive safely.");
  }
  return json;
}
