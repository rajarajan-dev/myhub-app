import type { SQLiteDatabase } from "expo-sqlite";

export const CURRENT_SCHEMA_VERSION = 2;

type Migration = {
  version: number;
  sql: string;
};

type MigrationConnection = Pick<
  SQLiteDatabase,
  "getFirstAsync" | "withExclusiveTransactionAsync"
>;

const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE todos (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL CHECK (length(trim(title)) > 0),
        description TEXT,
        due_date TEXT,
        due_time TEXT,
        priority TEXT NOT NULL DEFAULT 'medium'
          CHECK (priority IN ('low', 'medium', 'high')),
        is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
        is_today INTEGER NOT NULL DEFAULT 0 CHECK (is_today IN (0, 1)),
        is_important INTEGER NOT NULL DEFAULT 0 CHECK (is_important IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        CHECK (due_time IS NULL OR due_date IS NOT NULL)
      );

      CREATE INDEX todos_due_date_idx
        ON todos (due_date, due_time)
        WHERE deleted_at IS NULL;
      CREATE INDEX todos_completion_idx
        ON todos (is_completed, updated_at DESC)
        WHERE deleted_at IS NULL;

      CREATE TABLE notes (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL CHECK (length(trim(title)) > 0),
        content TEXT NOT NULL DEFAULT '',
        is_pinned INTEGER NOT NULL DEFAULT 0 CHECK (is_pinned IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE INDEX notes_pinned_updated_idx
        ON notes (is_pinned DESC, updated_at DESC)
        WHERE deleted_at IS NULL;

      CREATE TABLE links (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL CHECK (length(trim(title)) > 0),
        url TEXT NOT NULL CHECK (length(trim(url)) > 0),
        description TEXT,
        is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE INDEX links_favorite_updated_idx
        ON links (is_favorite DESC, updated_at DESC)
        WHERE deleted_at IS NULL;

      CREATE TABLE app_metadata (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    sql: `
      INSERT INTO app_metadata (key, value) VALUES ('data_revision', '0')
        ON CONFLICT(key) DO NOTHING;

      CREATE TRIGGER todos_data_revision_insert AFTER INSERT ON todos BEGIN
        UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_revision';
      END;
      CREATE TRIGGER todos_data_revision_update AFTER UPDATE ON todos BEGIN
        UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_revision';
      END;
      CREATE TRIGGER todos_data_revision_delete AFTER DELETE ON todos BEGIN
        UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_revision';
      END;
      CREATE TRIGGER notes_data_revision_insert AFTER INSERT ON notes BEGIN
        UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_revision';
      END;
      CREATE TRIGGER notes_data_revision_update AFTER UPDATE ON notes BEGIN
        UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_revision';
      END;
      CREATE TRIGGER notes_data_revision_delete AFTER DELETE ON notes BEGIN
        UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_revision';
      END;
      CREATE TRIGGER links_data_revision_insert AFTER INSERT ON links BEGIN
        UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_revision';
      END;
      CREATE TRIGGER links_data_revision_update AFTER UPDATE ON links BEGIN
        UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_revision';
      END;
      CREATE TRIGGER links_data_revision_delete AFTER DELETE ON links BEGIN
        UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'data_revision';
      END;
    `,
  },
];

export class UnsupportedDatabaseVersionError extends Error {
  constructor(readonly databaseVersion: number) {
    super(
      `Database schema version ${databaseVersion} is newer than this app supports (${CURRENT_SCHEMA_VERSION}).`,
    );
    this.name = "UnsupportedDatabaseVersionError";
  }
}

export async function migrateDatabase(database: MigrationConnection): Promise<void> {
  const row = await database.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion > CURRENT_SCHEMA_VERSION) {
    throw new UnsupportedDatabaseVersionError(currentVersion);
  }

  for (const migration of MIGRATIONS) {
    if (migration.version <= currentVersion) continue;

    await database.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.execAsync(migration.sql);
      await transaction.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
  }
}
