import type { SQLiteDatabase } from "expo-sqlite";
import type {
  CreateLinkInput,
  LinkListOptions,
  LinkRecord,
  UpdateLinkInput,
} from "../models";
import { validateLinkInput, validateRecordId } from "../validation";
import { assertGroupFeature } from "./groups";
import {
  defaultRepositoryDependencies,
  toBoolean,
  type RepositoryDependencies,
} from "./dependencies";

type LinkRow = Omit<LinkRecord, "isFavorite" | "createdAt" | "updatedAt" | "deletedAt" | "groupId"> & {
  is_favorite: number | boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  group_id: string | null;
};

function mapLink(row: LinkRow): LinkRecord {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    description: row.description,
    isFavorite: toBoolean(row.is_favorite),
    groupId: row.group_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export class LinkRepository {
  constructor(
    private readonly database: SQLiteDatabase,
    private readonly dependencies: RepositoryDependencies = defaultRepositoryDependencies,
  ) {}

  async list(options: LinkListOptions = {}): Promise<LinkRecord[]> {
    const conditions: string[] = [];
    const parameters: (string | number)[] = [];

    if (!options.includeDeleted) conditions.push("deleted_at IS NULL");
    if (options.isFavorite !== undefined) {
      conditions.push("is_favorite = ?");
      parameters.push(options.isFavorite ? 1 : 0);
    }
    if (options.groupId !== undefined) {
      conditions.push(options.groupId === null ? "group_id IS NULL" : "group_id = ?");
      if (options.groupId !== null) parameters.push(options.groupId);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = await this.database.getAllAsync<LinkRow>(
      `SELECT * FROM links ${where}
       ORDER BY is_favorite DESC, updated_at DESC`,
      ...parameters,
    );
    return rows.map(mapLink);
  }

  async getById(id: string, includeDeleted = false): Promise<LinkRecord | null> {
    validateRecordId(id);
    const deletedCondition = includeDeleted ? "" : " AND deleted_at IS NULL";
    const row = await this.database.getFirstAsync<LinkRow>(
      `SELECT * FROM links WHERE id = ?${deletedCondition}`,
      id,
    );
    return row ? mapLink(row) : null;
  }

  async create(input: CreateLinkInput): Promise<LinkRecord> {
    const validated = validateLinkInput(input);
    await assertGroupFeature(this.database, validated.groupId, "link");
    const id = this.dependencies.createId();
    const now = this.dependencies.now();

    await this.database.runAsync(
      `INSERT INTO links (
        id, title, url, description, is_favorite, group_id, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      id,
      validated.title,
      validated.url,
      validated.description,
      validated.isFavorite ? 1 : 0,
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

  async update(id: string, input: UpdateLinkInput): Promise<LinkRecord | null> {
    validateRecordId(id);
    const existing = await this.getById(id);
    if (!existing) return null;

    const validated = validateLinkInput({ ...existing, ...input });
    await assertGroupFeature(this.database, validated.groupId, "link");
    const updatedAt = this.dependencies.now();
    await this.database.runAsync(
      `UPDATE links SET title = ?, url = ?, description = ?, is_favorite = ?, group_id = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      validated.title,
      validated.url,
      validated.description,
      validated.isFavorite ? 1 : 0,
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
      `UPDATE links SET deleted_at = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      deletedAt,
      deletedAt,
      id,
    );
    return result.changes > 0;
  }
}
