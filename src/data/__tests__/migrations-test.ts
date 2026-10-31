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
  it("creates the initial schema in one exclusive transaction", async () => {
    const { database, transaction } = createMigrationDatabase(0);

    await migrateDatabase(database as never);

    expect(database.withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    const schemaSql = transaction.execAsync.mock.calls[0]?.[0] ?? "";
    expect(schemaSql).toContain("CREATE TABLE todos");
    expect(schemaSql).toContain("CREATE TABLE notes");
    expect(schemaSql).toContain("CREATE TABLE links");
    expect(schemaSql).toContain("CREATE TABLE app_metadata");
    expect(schemaSql).toContain("deleted_at TEXT");
    expect(transaction.execAsync).toHaveBeenLastCalledWith(
      `PRAGMA user_version = ${CURRENT_SCHEMA_VERSION}`,
    );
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
