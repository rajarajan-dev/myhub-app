import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";
import { migrateDatabase } from "./migrations";

const DATABASE_NAME = "myhub.db";

let databasePromise: Promise<SQLiteDatabase> | null = null;

async function openAndInitializeDatabase(): Promise<SQLiteDatabase> {
  const database = await openDatabaseAsync(DATABASE_NAME);

  try {
    await database.execAsync("PRAGMA journal_mode = WAL;");
    await database.execAsync("PRAGMA foreign_keys = ON;");
    await migrateDatabase(database);
    return database;
  } catch (error) {
    await database.closeAsync();
    throw error;
  }
}

/** Opens the shared MyHub database and applies pending migrations once per app process. */
export function getDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    const opening = openAndInitializeDatabase();
    databasePromise = opening;
    void opening.catch(() => {
      if (databasePromise === opening) databasePromise = null;
    });
  }

  return databasePromise;
}
