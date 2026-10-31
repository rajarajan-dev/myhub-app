import { CURRENT_SCHEMA_VERSION } from "../migrations";
import type { MyHubBackup } from "./backup-format";

type BackupSchemaMigration = (backup: MyHubBackup) => MyHubBackup;

// Schema v2 added data revision tracking to SQLite. It did not change the
// serialized todo, note, or link shapes, so v1 backups can be promoted as-is.
const BACKUP_SCHEMA_MIGRATIONS: Record<number, BackupSchemaMigration> = {
  1: (backup) => ({ ...backup, schemaVersion: 2 }),
};

export function migrateBackupToCurrentSchema(backup: MyHubBackup): MyHubBackup {
  if (backup.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error("This backup was created by a newer version of MyHub. Update the app before restoring it.");
  }

  let migrated = backup;
  while (migrated.schemaVersion < CURRENT_SCHEMA_VERSION) {
    const migration = BACKUP_SCHEMA_MIGRATIONS[migrated.schemaVersion];
    if (!migration) {
      throw new Error(`This backup uses an unsupported data schema version (${migrated.schemaVersion}).`);
    }
    migrated = migration(migrated);
  }
  return migrated;
}
