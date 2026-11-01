import type { SQLiteDatabase } from "expo-sqlite";
import type { CreateGroupInput, GroupFeature, ItemGroup, UpdateGroupInput } from "../models";
import { DataValidationError, validateGroupInput, validateRecordId } from "../validation";
import { defaultRepositoryDependencies, type RepositoryDependencies } from "./dependencies";

export async function assertGroupFeature(database: SQLiteDatabase, groupId: string | null, feature: GroupFeature): Promise<void> {
  if (groupId === null) return;
  const row = await database.getFirstAsync<{ feature: string }>(
    "SELECT feature FROM item_groups WHERE id = ? AND deleted_at IS NULL",
    groupId,
  );
  if (row?.feature !== feature) throw new DataValidationError("The selected group is unavailable for this list.", "groupId");
}

type GroupRow = Omit<ItemGroup, "createdAt" | "updatedAt" | "deletedAt"> & {
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

function mapGroup(row: GroupRow): ItemGroup {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    feature: row.feature as GroupFeature,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export class GroupRepository {
  constructor(
    private readonly database: SQLiteDatabase,
    private readonly dependencies: RepositoryDependencies = defaultRepositoryDependencies,
  ) {}

  async list(feature: GroupFeature, includeDeleted = false): Promise<ItemGroup[]> {
    const deleted = includeDeleted ? "" : " AND deleted_at IS NULL";
    const rows = await this.database.getAllAsync<GroupRow>(
      `SELECT * FROM item_groups WHERE feature = ?${deleted} ORDER BY name COLLATE NOCASE`,
      feature,
    );
    return rows.map(mapGroup);
  }

  async getById(id: string, includeDeleted = false): Promise<ItemGroup | null> {
    validateRecordId(id);
    const deleted = includeDeleted ? "" : " AND deleted_at IS NULL";
    const row = await this.database.getFirstAsync<GroupRow>(
      `SELECT * FROM item_groups WHERE id = ?${deleted}`,
      id,
    );
    return row ? mapGroup(row) : null;
  }

  async create(input: CreateGroupInput): Promise<ItemGroup> {
    const validated = validateGroupInput(input);
    const id = this.dependencies.createId();
    const now = this.dependencies.now();
    await this.database.runAsync(
      "INSERT INTO item_groups (id, name, feature, color, created_at, updated_at, deleted_at) VALUES (?, ?, ?, ?, ?, ?, NULL)",
      id, validated.name, validated.feature, validated.color, now, now,
    );
    return { id, ...validated, createdAt: now, updatedAt: now, deletedAt: null };
  }

  async update(id: string, input: UpdateGroupInput): Promise<ItemGroup | null> {
    validateRecordId(id);
    const existing = await this.getById(id);
    if (!existing) return null;
    const validated = validateGroupInput({ name: input.name ?? existing.name, feature: existing.feature, color: input.color ?? existing.color });
    await this.database.runAsync(
      "UPDATE item_groups SET name = ?, color = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL",
      validated.name, validated.color, this.dependencies.now(), id,
    );
    return this.getById(id);
  }

  async softDelete(id: string): Promise<boolean> {
    validateRecordId(id);
    const existing = await this.getById(id);
    if (!existing) return false;
    const now = this.dependencies.now();
    const table = existing.feature === "todo" ? "todos" : existing.feature === "note" ? "notes" : "links";
    await this.database.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync(
        `UPDATE ${table} SET group_id = NULL, updated_at = ? WHERE group_id = ? AND deleted_at IS NULL`,
        now, id,
      );
      await transaction.runAsync(
        "UPDATE item_groups SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL",
        now, now, id,
      );
    });
    return true;
  }
}
