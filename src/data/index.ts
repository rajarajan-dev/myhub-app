import { getDatabase } from "./database";
import { LinkRepository } from "./repositories/links";
import { GroupRepository } from "./repositories/groups";
import { MetadataRepository } from "./repositories/metadata";
import { NoteRepository } from "./repositories/notes";
import { TodoRepository } from "./repositories/todos";

export * from "./models";
export { CURRENT_SCHEMA_VERSION, migrateDatabase } from "./migrations";
export { DataValidationError } from "./validation";
export * from "./backup/backup-format";
export { getUtf8ByteLength, MAX_LINK_URL_LENGTH, MAX_NOTE_CONTENT_LENGTH, MAX_TODO_DESCRIPTION_LENGTH } from "./validation";
export { createBackupSnapshot, mergeDataFromBackup, readDataRevision, replaceDataFromBackup } from "./backup/backup-service";

export interface MyHubDataLayer {
  todos: TodoRepository;
  notes: NoteRepository;
  links: LinkRepository;
  groups: GroupRepository;
  metadata: MetadataRepository;
}

let dataLayerPromise: Promise<MyHubDataLayer> | null = null;

/** Returns the singleton repositories backed by the migrated MyHub database. */
export function getDataLayer(): Promise<MyHubDataLayer> {
  if (!dataLayerPromise) {
    const initializing = getDatabase().then((database) => ({
      todos: new TodoRepository(database),
      notes: new NoteRepository(database),
      links: new LinkRepository(database),
      groups: new GroupRepository(database),
      metadata: new MetadataRepository(database),
    }));
    dataLayerPromise = initializing;
    void initializing.catch(() => {
      if (dataLayerPromise === initializing) dataLayerPromise = null;
    });
  }

  return dataLayerPromise;
}
