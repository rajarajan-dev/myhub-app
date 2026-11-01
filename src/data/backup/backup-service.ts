import Constants from "expo-constants";
import { getDatabase } from "../database";
import { CURRENT_SCHEMA_VERSION } from "../migrations";
import type { ItemGroup, LinkRecord, Note, Todo, TodoPriority } from "../models";
import { migrateBackupToCurrentSchema } from "./backup-migrations";
import { parseBackup, type MyHubBackup } from "./backup-format";

type TodoRow = Omit<Todo, "dueDate" | "dueTime" | "isCompleted" | "isToday" | "isImportant" | "groupId" | "createdAt" | "updatedAt" | "deletedAt"> & {
  due_date: string | null; due_time: string | null; is_completed: number; is_today: number; is_important: number; group_id: string | null; created_at: string; updated_at: string; deleted_at: string | null;
};
type NoteRow = Omit<Note, "isPinned" | "groupId" | "createdAt" | "updatedAt" | "deletedAt"> & { is_pinned: number; group_id: string | null; created_at: string; updated_at: string; deleted_at: string | null };
type LinkRow = Omit<LinkRecord, "isFavorite" | "groupId" | "createdAt" | "updatedAt" | "deletedAt"> & { is_favorite: number; group_id: string | null; created_at: string; updated_at: string; deleted_at: string | null };
type GroupRow = Omit<ItemGroup, "feature" | "createdAt" | "updatedAt" | "deletedAt"> & { feature: string; created_at: string; updated_at: string; deleted_at: string | null };

export async function createBackupSnapshot(now = new Date()): Promise<MyHubBackup> {
  const database = await getDatabase();
  let snapshot: MyHubBackup["data"] | null = null;
  let dataRevision = 0;

  await database.withExclusiveTransactionAsync(async (transaction) => {
    const revisionRow = await transaction.getFirstAsync<{ value: string }>("SELECT value FROM app_metadata WHERE key = 'data_revision'");
    dataRevision = Number(revisionRow?.value ?? 0);
    const todoRows = await transaction.getAllAsync<TodoRow>("SELECT * FROM todos ORDER BY id");
    const noteRows = await transaction.getAllAsync<NoteRow>("SELECT * FROM notes ORDER BY id");
    const linkRows = await transaction.getAllAsync<LinkRow>("SELECT * FROM links ORDER BY id");
    const groupRows = await transaction.getAllAsync<GroupRow>("SELECT * FROM item_groups ORDER BY id");
    snapshot = {
      todos: todoRows.map((row) => ({
        id: row.id, title: row.title, description: row.description, dueDate: row.due_date, dueTime: row.due_time,
        priority: row.priority as TodoPriority, isCompleted: row.is_completed === 1, isToday: row.is_today === 1,
        isImportant: row.is_important === 1, groupId: row.group_id, createdAt: row.created_at, updatedAt: row.updated_at, deletedAt: row.deleted_at,
      })),
      notes: noteRows.map((row) => ({
        id: row.id, title: row.title, content: row.content, isPinned: row.is_pinned === 1,
        groupId: row.group_id, createdAt: row.created_at, updatedAt: row.updated_at, deletedAt: row.deleted_at,
      })),
      links: linkRows.map((row) => ({
        id: row.id, title: row.title, url: row.url, description: row.description, isFavorite: row.is_favorite === 1,
        groupId: row.group_id, createdAt: row.created_at, updatedAt: row.updated_at, deletedAt: row.deleted_at,
      })),
      groups: groupRows.map((row) => ({
        id: row.id, name: row.name, color: row.color, feature: row.feature as ItemGroup["feature"],
        createdAt: row.created_at, updatedAt: row.updated_at, deletedAt: row.deleted_at,
      })),
    };
  });

  if (!snapshot) throw new Error("A consistent data snapshot could not be created.");
  return parseBackup(JSON.stringify({
    format: "myhub-data-backup", formatVersion: 1, schemaVersion: CURRENT_SCHEMA_VERSION, dataRevision,
    appVersion: Constants.expoConfig?.version ?? "unknown", exportedAt: now.toISOString(), data: snapshot,
  }));
}

export async function replaceDataFromBackup(backup: MyHubBackup): Promise<void> {
  const safeBackup = migrateBackupToCurrentSchema(parseBackup(JSON.stringify(backup)));

  const database = await getDatabase();
  await database.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.execAsync("DELETE FROM todos; DELETE FROM notes; DELETE FROM links; DELETE FROM item_groups;");

    for (const group of safeBackup.data.groups) {
      await transaction.runAsync(
        "INSERT INTO item_groups (id, name, feature, color, created_at, updated_at, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        group.id, group.name, group.feature, group.color, group.createdAt, group.updatedAt, group.deletedAt,
      );
    }

    for (const todo of safeBackup.data.todos) {
      await transaction.runAsync(
        `INSERT INTO todos (id, title, description, due_date, due_time, priority, is_completed, is_today, is_important, group_id, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        todo.id, todo.title, todo.description, todo.dueDate, todo.dueTime, todo.priority,
        todo.isCompleted ? 1 : 0, todo.isToday ? 1 : 0, todo.isImportant ? 1 : 0, todo.groupId,
        todo.createdAt, todo.updatedAt, todo.deletedAt,
      );
    }
    for (const note of safeBackup.data.notes) {
      await transaction.runAsync(
        "INSERT INTO notes (id, title, content, is_pinned, group_id, created_at, updated_at, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        note.id, note.title, note.content, note.isPinned ? 1 : 0, note.groupId, note.createdAt, note.updatedAt, note.deletedAt,
      );
    }
    for (const link of safeBackup.data.links) {
      await transaction.runAsync(
        "INSERT INTO links (id, title, url, description, is_favorite, group_id, created_at, updated_at, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        link.id, link.title, link.url, link.description, link.isFavorite ? 1 : 0, link.groupId, link.createdAt, link.updatedAt, link.deletedAt,
      );
    }

    // Table triggers increment this for each row, but an empty restore also
    // changes the local dataset and must produce a distinct revision.
    await transaction.runAsync(
      "UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_revision'",
    );
  });
}

export type BackupMergeConflictPolicy = "preferIncoming" | "preferExisting";

export async function mergeDataFromBackup(
  backup: MyHubBackup,
  conflictPolicy: BackupMergeConflictPolicy = "preferIncoming",
): Promise<void> {
  const safeBackup = migrateBackupToCurrentSchema(parseBackup(JSON.stringify(backup)));
  const updateCondition = conflictPolicy === "preferIncoming" ? ">=" : ">";

  const database = await getDatabase();
  await database.withExclusiveTransactionAsync(async (transaction) => {
    for (const group of safeBackup.data.groups) {
      await transaction.runAsync(
        `INSERT INTO item_groups (id, name, feature, color, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name=excluded.name, feature=excluded.feature, color=excluded.color, created_at=excluded.created_at,
           updated_at=excluded.updated_at, deleted_at=excluded.deleted_at
         WHERE excluded.updated_at ${updateCondition} item_groups.updated_at`,
        group.id, group.name, group.feature, group.color, group.createdAt, group.updatedAt, group.deletedAt,
      );
    }
    for (const todo of safeBackup.data.todos) {
      await transaction.runAsync(
        `INSERT INTO todos (id, title, description, due_date, due_time, priority, is_completed, is_today, is_important, group_id, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET title=excluded.title, description=excluded.description, due_date=excluded.due_date,
           due_time=excluded.due_time, priority=excluded.priority, is_completed=excluded.is_completed, is_today=excluded.is_today,
           is_important=excluded.is_important, group_id=excluded.group_id, created_at=excluded.created_at, updated_at=excluded.updated_at, deleted_at=excluded.deleted_at
         WHERE excluded.updated_at ${updateCondition} todos.updated_at`,
        todo.id, todo.title, todo.description, todo.dueDate, todo.dueTime, todo.priority,
        todo.isCompleted ? 1 : 0, todo.isToday ? 1 : 0, todo.isImportant ? 1 : 0, todo.groupId,
        todo.createdAt, todo.updatedAt, todo.deletedAt,
      );
    }
    for (const note of safeBackup.data.notes) {
      await transaction.runAsync(
        `INSERT INTO notes (id, title, content, is_pinned, group_id, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET title=excluded.title, content=excluded.content, is_pinned=excluded.is_pinned,
           group_id=excluded.group_id, created_at=excluded.created_at, updated_at=excluded.updated_at, deleted_at=excluded.deleted_at
         WHERE excluded.updated_at ${updateCondition} notes.updated_at`,
        note.id, note.title, note.content, note.isPinned ? 1 : 0, note.groupId, note.createdAt, note.updatedAt, note.deletedAt,
      );
    }
    for (const link of safeBackup.data.links) {
      await transaction.runAsync(
        `INSERT INTO links (id, title, url, description, is_favorite, group_id, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET title=excluded.title, url=excluded.url, description=excluded.description,
           is_favorite=excluded.is_favorite, group_id=excluded.group_id, created_at=excluded.created_at, updated_at=excluded.updated_at, deleted_at=excluded.deleted_at
         WHERE excluded.updated_at ${updateCondition} links.updated_at`,
        link.id, link.title, link.url, link.description, link.isFavorite ? 1 : 0, link.groupId, link.createdAt, link.updatedAt, link.deletedAt,
      );
    }
  });
}

export async function readDataRevision(): Promise<number> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ value: string }>("SELECT value FROM app_metadata WHERE key = 'data_revision'");
  const revision = Number(row?.value ?? 0);
  return Number.isSafeInteger(revision) && revision >= 0 ? revision : 0;
}
