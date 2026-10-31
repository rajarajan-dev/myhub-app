import {
  CURRENT_SCHEMA_VERSION,
  migrateDatabase,
  UnsupportedDatabaseVersionError,
} from "../migrations";

function createMigrationDatabase(version: number) {
  const transaction = { execAsync: jest.fn(async (_sql: string) => undefined) };
  const database = {
    getFirstAsync: jest.fn(async () => ({ user_version: version })),
    withExclusiveTransactionAsync: jest.fn(
      async (callback: (tx: typeof transaction) => Promise<void>) => callback(transaction),
    ),
  };

  return { database, transaction };
}

describe("SQLite schema migrations", () => {
  it("creates the initial schema and data revision triggers in exclusive transactions", async () => {
    const { database, transaction } = createMigrationDatabase(0);

    await migrateDatabase(database as never);

    expect(database.withExclusiveTransactionAsync).toHaveBeenCalledTimes(2);
    const schemaSql = transaction.execAsync.mock.calls[0]?.[0] ?? "";
    expect(schemaSql).toContain("CREATE TABLE todos");
    expect(schemaSql).toContain("CREATE TABLE notes");
    expect(schemaSql).toContain("CREATE TABLE links");
    expect(schemaSql).toContain("CREATE TABLE app_metadata");
    expect(schemaSql).toContain("deleted_at TEXT");
    const revisionSql = transaction.execAsync.mock.calls[2]?.[0] ?? "";
    expect(revisionSql).toContain("todos_data_revision_insert");
    expect(revisionSql).toContain("notes_data_revision_update");
    expect(revisionSql).toContain("links_data_revision_delete");
    expect(transaction.execAsync).toHaveBeenLastCalledWith(
      `PRAGMA user_version = ${CURRENT_SCHEMA_VERSION}`,
    );
  });

  it("adds data revision triggers to an existing version 1 database", async () => {
    const { database, transaction } = createMigrationDatabase(1);
    await migrateDatabase(database as never);
    expect(database.withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(transaction.execAsync.mock.calls[0]?.[0]).toContain("data_revision");
  });

  it("does nothing when the database is already current", async () => {
    const { database } = createMigrationDatabase(CURRENT_SCHEMA_VERSION);

    await migrateDatabase(database as never);

    expect(database.withExclusiveTransactionAsync).not.toHaveBeenCalled();
  });

  it("rejects databases created by a newer app version", async () => {
    const { database } = createMigrationDatabase(CURRENT_SCHEMA_VERSION + 1);

    await expect(migrateDatabase(database as never)).rejects.toBeInstanceOf(
      UnsupportedDatabaseVersionError,
    );
    expect(database.withExclusiveTransactionAsync).not.toHaveBeenCalled();
  });
});
