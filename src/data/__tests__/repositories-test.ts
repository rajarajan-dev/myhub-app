import type { SQLiteDatabase } from "expo-sqlite";
import { LinkRepository } from "../repositories/links";
import { GroupRepository } from "../repositories/groups";
import { NoteRepository } from "../repositories/notes";
import { TodoRepository } from "../repositories/todos";

function createDatabase(runResult = { changes: 1, lastInsertRowId: 1 }) {
  return {
    runAsync: jest.fn(async () => runResult),
    getFirstAsync: jest.fn(async () => null),
    getAllAsync: jest.fn(async () => []),
  } as unknown as jest.Mocked<SQLiteDatabase>;
}

const dependencies = {
  createId: () => "todo-id",
  now: () => "2026-10-31T09:00:00.000Z",
};

describe("SQLite repositories", () => {
  it("creates todos with stable IDs, normalized values, and parameterized SQL", async () => {
    const database = createDatabase();
    const repository = new TodoRepository(database, dependencies);

    const todo = await repository.create({
      title: "  Buy birthday gift ",
      dueDate: "2026-11-01",
      dueTime: "18:00",
      isImportant: true,
    });

    expect(todo).toMatchObject({
      id: "todo-id",
      title: "Buy birthday gift",
      priority: "medium",
      isImportant: true,
      isCompleted: false,
      createdAt: dependencies.now(),
      updatedAt: dependencies.now(),
      deletedAt: null,
    });
    const [sql, ...params] = database.runAsync.mock.calls[0] ?? [];
    expect(sql).toContain("INSERT INTO todos");
    expect(sql).not.toContain("Buy birthday gift");
    expect(params).toContain("Buy birthday gift");
  });

  it("filters todo lists using bound parameters and excludes deleted rows by default", async () => {
    const database = createDatabase();
    const repository = new TodoRepository(database, dependencies);

    await repository.list({ isCompleted: false, dueBefore: "2026-12-01" });

    const [sql, ...params] = database.getAllAsync.mock.calls[0] ?? [];
    expect(sql).toContain("deleted_at IS NULL");
    expect(sql).toContain("is_completed = ?");
    expect(sql).toContain("due_date <= ?");
    expect(params).toEqual([0, "2026-12-01"]);
  });

  it("writes note and link content through parameters", async () => {
    const noteDatabase = createDatabase();
    const linkDatabase = createDatabase();

    const note = await new NoteRepository(noteDatabase, dependencies).create({
      title: "Project ideas",
      content: "- Offline mode",
      isPinned: true,
    });
    const link = await new LinkRepository(linkDatabase, dependencies).create({
      title: "React Native Docs",
      url: "https://reactnative.dev",
      isFavorite: true,
    });

    expect(note.isPinned).toBe(true);
    expect(noteDatabase.runAsync.mock.calls[0]?.[0]).toContain("INSERT INTO notes");
    expect(noteDatabase.runAsync.mock.calls[0]).toContain("- Offline mode");
    expect(link.isFavorite).toBe(true);
    expect(linkDatabase.runAsync.mock.calls[0]?.[0]).toContain("INSERT INTO links");
    expect(linkDatabase.runAsync.mock.calls[0]).toContain("https://reactnative.dev");
  });

  it("soft-deletes records so future sync can propagate deletions", async () => {
    const database = createDatabase({ changes: 1, lastInsertRowId: 0 });
    const repository = new TodoRepository(database, dependencies);

    await expect(repository.softDelete("todo-id")).resolves.toBe(true);

    const [sql, ...params] = database.runAsync.mock.calls[0] ?? [];
    expect(sql).toContain("SET deleted_at = ?, updated_at = ?");
    expect(sql).toContain("deleted_at IS NULL");
    expect(params).toEqual([
      dependencies.now(),
      dependencies.now(),
      "todo-id",
    ]);
  });

  it("does not execute a repository write when validation fails", async () => {
    const database = createDatabase();
    const repository = new LinkRepository(database, dependencies);

    await expect(
      repository.create({ title: "Unsafe URL", url: "javascript:alert(1)" }),
    ).rejects.toThrow();
    expect(database.runAsync).not.toHaveBeenCalled();
  });

  it("soft-deletes a group and clears assignments atomically without deleting records", async () => {
    const groupRow = { id: "group-1", name: "Work", feature: "todo", created_at: dependencies.now(), updated_at: dependencies.now(), deleted_at: null };
    const database = {
      runAsync: jest.fn(async () => ({ changes: 1, lastInsertRowId: 0 })),
      getFirstAsync: jest.fn(async () => groupRow),
      getAllAsync: jest.fn(async () => []),
      withExclusiveTransactionAsync: jest.fn(async (callback: (transaction: SQLiteDatabase) => Promise<void>) => callback(database as unknown as SQLiteDatabase)),
    } as unknown as jest.Mocked<SQLiteDatabase>;
    const repository = new GroupRepository(database, dependencies);

    await expect(repository.softDelete("group-1")).resolves.toBe(true);

    expect(database.withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(database.runAsync).toHaveBeenCalledTimes(2);
    expect(database.runAsync.mock.calls[0]?.[0]).toContain("UPDATE todos SET group_id = NULL");
    expect(database.runAsync.mock.calls[1]?.[0]).toContain("UPDATE item_groups SET deleted_at");
  });
});
