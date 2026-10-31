import type { SQLiteDatabase } from "expo-sqlite";
import type { DataMetadata } from "../models";
import { validateRecordId } from "../validation";

export class MetadataRepository {
  constructor(private readonly database: SQLiteDatabase) {}

  async get(key: string): Promise<string | null> {
    validateRecordId(key);
    const row = await this.database.getFirstAsync<DataMetadata>(
      "SELECT key, value FROM app_metadata WHERE key = ?",
      key,
    );
    return row?.value ?? null;
  }

  async set(key: string, value: string): Promise<void> {
    validateRecordId(key);
    await this.database.runAsync(
      `INSERT INTO app_metadata (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      key,
      value,
    );
  }

  async delete(key: string): Promise<boolean> {
    validateRecordId(key);
    const result = await this.database.runAsync(
      "DELETE FROM app_metadata WHERE key = ?",
      key,
    );
    return result.changes > 0;
  }
}
