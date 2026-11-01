import type { SQLiteDatabase } from "expo-sqlite";
import type { CreateNoteInput, Note, NoteListOptions, UpdateNoteInput } from "../models";
import { validateNoteInput, validateRecordId } from "../validation";
import { assertGroupFeature } from "./groups";
import {
  defaultRepositoryDependencies,
  toBoolean,
  type RepositoryDependencies,
} from "./dependencies";

type NoteRow = Omit<Note, "isPinned" | "createdAt" | "updatedAt" | "deletedAt" | "groupId"> & {
  is_pinned: number | boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  group_id: string | null;
};

function mapNote(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    isPinned: toBoolean(row.is_pinned),
    groupId: row.group_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export class NoteRepository {
  constructor(
    private readonly database: SQLiteDatabase,
    private readonly dependencies: RepositoryDependencies = defaultRepositoryDependencies,
  ) {}

  async list(options: NoteListOptions = {}): Promise<Note[]> {
    const conditions: string[] = [];
    const parameters: (string | number)[] = [];

    if (!options.includeDeleted) conditions.push("deleted_at IS NULL");
    if (options.isPinned !== undefined) {
      conditions.push("is_pinned = ?");
      parameters.push(options.isPinned ? 1 : 0);
    }
    if (options.groupId !== undefined) {
      conditions.push(options.groupId === null ? "group_id IS NULL" : "group_id = ?");
      if (options.groupId !== null) parameters.push(options.groupId);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = await this.database.getAllAsync<NoteRow>(
      `SELECT * FROM notes ${where}
       ORDER BY is_pinned DESC, updated_at DESC`,
      ...parameters,
    );
    return rows.map(mapNote);
  }

  async getById(id: string, includeDeleted = false): Promise<Note | null> {
    validateRecordId(id);
    const deletedCondition = includeDeleted ? "" : " AND deleted_at IS NULL";
    const row = await this.database.getFirstAsync<NoteRow>(
      `SELECT * FROM notes WHERE id = ?${deletedCondition}`,
      id,
    );
    return row ? mapNote(row) : null;
  }

  async create(input: CreateNoteInput): Promise<Note> {
    const validated = validateNoteInput(input);
    await assertGroupFeature(this.database, validated.groupId, "note");
    const id = this.dependencies.createId();
    const now = this.dependencies.now();

    await this.database.runAsync(
      `INSERT INTO notes (
        id, title, content, is_pinned, group_id, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
      id,
      validated.title,
      validated.content,
      validated.isPinned ? 1 : 0,
      validated.groupId,
      now,
      now,
    );

    return {
      id,
      ...validated,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
  }

  async update(id: string, input: UpdateNoteInput): Promise<Note | null> {
    validateRecordId(id);
    const existing = await this.getById(id);
    if (!existing) return null;

    const validated = validateNoteInput({ ...existing, ...input });
    await assertGroupFeature(this.database, validated.groupId, "note");
    const updatedAt = this.dependencies.now();
    await this.database.runAsync(
      `UPDATE notes SET title = ?, content = ?, is_pinned = ?, group_id = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      validated.title,
      validated.content,
      validated.isPinned ? 1 : 0,
      validated.groupId,
      updatedAt,
      id,
    );

    return this.getById(id);
  }

  async softDelete(id: string): Promise<boolean> {
    validateRecordId(id);
    const deletedAt = this.dependencies.now();
    const result = await this.database.runAsync(
      `UPDATE notes SET deleted_at = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      deletedAt,
      deletedAt,
      id,
    );
    return result.changes > 0;
  }
}
