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

    expect(database.withExclusiveTransactionAsync).toHaveBeenCalledTimes(4);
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
    const groupSql = transaction.execAsync.mock.calls[4]?.[0] ?? "";
    expect(groupSql).toContain("CREATE TABLE item_groups");
    expect(groupSql).toContain("ALTER TABLE todos ADD COLUMN group_id");
    expect(groupSql).toContain("ON DELETE SET NULL");
    expect(transaction.execAsync.mock.calls[6]?.[0]).toContain("ADD COLUMN color TEXT");
    expect(transaction.execAsync).toHaveBeenLastCalledWith(
      `PRAGMA user_version = ${CURRENT_SCHEMA_VERSION}`,
    );
  });

  it("adds data revision triggers to an existing version 1 database", async () => {
    const { database, transaction } = createMigrationDatabase(1);
    await migrateDatabase(database as never);
    expect(database.withExclusiveTransactionAsync).toHaveBeenCalledTimes(3);
    expect(transaction.execAsync.mock.calls[0]?.[0]).toContain("data_revision");
  });

  it("adds groups and their color field to a version 2 database", async () => {
    const { database, transaction } = createMigrationDatabase(2);
    await migrateDatabase(database as never);
    expect(database.withExclusiveTransactionAsync).toHaveBeenCalledTimes(2);
    expect(transaction.execAsync.mock.calls[0]?.[0]).toContain("CREATE TABLE item_groups");
    expect(transaction.execAsync.mock.calls[2]?.[0]).toContain("ADD COLUMN color TEXT");
  });

  it("adds the default group color to existing version 3 groups", async () => {
    const { database, transaction } = createMigrationDatabase(3);
    await migrateDatabase(database as never);
    expect(database.withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(transaction.execAsync.mock.calls[0]?.[0]).toContain("DEFAULT '#2563EB'");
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
