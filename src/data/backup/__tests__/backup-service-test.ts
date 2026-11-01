import type { MyHubBackup } from "../backup-format";
import { mergeDataFromBackup, replaceDataFromBackup } from "../backup-service";

const mockTransaction = {
  execAsync: jest.fn(async (_sql: string) => undefined),
  runAsync: jest.fn(async (_sql: string, ..._params: unknown[]) => ({ changes: 1, lastInsertRowId: 1 })),
};
const mockDatabase = {
  withExclusiveTransactionAsync: jest.fn(async (task: (tx: typeof mockTransaction) => Promise<void>) => task(mockTransaction)),
};

jest.mock("../../database", () => ({ getDatabase: async () => mockDatabase }));

const validBackup: MyHubBackup = {
  format: "myhub-data-backup", formatVersion: 1, schemaVersion: 4, dataRevision: 1,
  appVersion: "1.0.0", exportedAt: "2026-10-31T10:00:00.000Z",
  data: {
    todos: [{ id: "todo-1", title: "Call home", description: null, dueDate: null, dueTime: null, priority: "medium", isCompleted: false, isToday: false, isImportant: false, groupId: "group-1", createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: null }],
    notes: [],
    links: [{ id: "link-1", title: "Docs", url: "https://reactnative.dev", description: null, isFavorite: true, groupId: null, createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: "2026-10-31T10:00:00.000Z" }],
    groups: [{ id: "group-1", name: "Work", color: "#10B981", feature: "todo", createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: null }],
  },
};

describe("backup restore database transaction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("replaces all collections in one exclusive transaction and keeps tombstones", async () => {
    await replaceDataFromBackup(validBackup);
    expect(mockDatabase.withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(mockTransaction.execAsync).toHaveBeenCalledWith("DELETE FROM todos; DELETE FROM notes; DELETE FROM links; DELETE FROM item_groups;");
    expect(mockTransaction.runAsync).toHaveBeenCalledTimes(4);
    expect(mockTransaction.runAsync.mock.calls[0]?.[0]).toContain("INSERT INTO item_groups");
    expect(mockTransaction.runAsync.mock.calls[0]).toContain("#10B981");
    expect(mockTransaction.runAsync.mock.calls[1]?.[0]).toContain("INSERT INTO todos");
    expect(mockTransaction.runAsync.mock.calls[1]).toContain("group-1");
    expect(mockTransaction.runAsync.mock.calls[2]).toContain("2026-10-31T10:00:00.000Z");
    expect(mockTransaction.runAsync.mock.calls[3]?.[0]).toContain("UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1");
  });

  it("advances the local data revision when restoring an empty backup", async () => {
    await replaceDataFromBackup({ ...validBackup, data: { todos: [], notes: [], links: [], groups: [] } });
    expect(mockTransaction.runAsync).toHaveBeenCalledTimes(1);
    expect(mockTransaction.runAsync.mock.calls[0]?.[0]).toContain("UPDATE app_metadata SET value = CAST(value AS INTEGER) + 1");
  });

  it("rejects invalid data before opening a database transaction", async () => {
    const invalid = { ...validBackup, data: { ...validBackup.data, links: [{ ...validBackup.data.links[0]!, url: "file:///private" }] } } as MyHubBackup;
    await expect(replaceDataFromBackup(invalid)).rejects.toThrow("invalid data");
    expect(mockDatabase.withExclusiveTransactionAsync).not.toHaveBeenCalled();
  });

  it("merges without clearing local data and uses updatedAt with imported ties winning", async () => {
    await mergeDataFromBackup(validBackup);
    expect(mockDatabase.withExclusiveTransactionAsync).toHaveBeenCalledTimes(1);
    expect(mockTransaction.execAsync).not.toHaveBeenCalled();
    expect(mockTransaction.runAsync).toHaveBeenCalledTimes(3);
    expect(mockTransaction.runAsync.mock.calls[0]?.[0]).toContain("INSERT INTO item_groups");
    expect(mockTransaction.runAsync.mock.calls[0]?.[0]).toContain("color=excluded.color");
    expect(mockTransaction.runAsync.mock.calls[0]).toContain("#10B981");
    expect(mockTransaction.runAsync.mock.calls[1]?.[0]).toContain("WHERE excluded.updated_at >= todos.updated_at");
    expect(mockTransaction.runAsync.mock.calls[2]?.[0]).toContain("WHERE excluded.updated_at >= links.updated_at");
  });

  it("preserves local records when timestamps tie during a Drive merge", async () => {
    await mergeDataFromBackup(validBackup, "preferExisting");

    expect(mockTransaction.execAsync).not.toHaveBeenCalled();
    expect(mockTransaction.runAsync.mock.calls[1]?.[0]).toContain("WHERE excluded.updated_at > todos.updated_at");
    expect(mockTransaction.runAsync.mock.calls[2]?.[0]).toContain("WHERE excluded.updated_at > links.updated_at");
  });
});
