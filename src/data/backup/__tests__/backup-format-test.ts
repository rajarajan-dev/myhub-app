import { BACKUP_FORMAT, parseBackup, serializeBackup, validateBackup } from "../backup-format";
import { migrateBackupToCurrentSchema } from "../backup-migrations";

const sampleBackup = {
  format: BACKUP_FORMAT,
  formatVersion: 1,
  schemaVersion: 2,
  dataRevision: 8,
  appVersion: "1.0.0",
  exportedAt: "2026-10-31T10:00:00.000Z",
  data: {
    todos: [{ id: "todo-1", title: "Call home", description: null, dueDate: null, dueTime: null, priority: "medium", isCompleted: false, isToday: true, isImportant: false, createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: null }],
    notes: [{ id: "note-1", title: "Ideas", content: "Keep offline", isPinned: true, createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: null }],
    links: [{ id: "link-1", title: "Docs", url: "https://reactnative.dev", description: null, isFavorite: false, createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: "2026-10-30T11:00:00.000Z" }],
  },
};

describe("MyHub backup format", () => {
  it("validates and round trips records, including deletion tombstones", () => {
    const result = parseBackup(serializeBackup(validateBackup(sampleBackup)));
    expect(result).toEqual(sampleBackup);
    expect(result.data.links[0]?.deletedAt).toBe("2026-10-30T11:00:00.000Z");
  });

  it("rejects malformed JSON and unknown backup formats", () => {
    expect(() => parseBackup("{" )).toThrow("not valid JSON");
    expect(() => validateBackup({ ...sampleBackup, format: "other" })).toThrow("not a MyHub backup");
  });

  it("rejects future format versions, duplicate IDs, and invalid record data", () => {
    expect(() => validateBackup({ ...sampleBackup, formatVersion: 9 })).toThrow("format version is not supported");
    expect(() => validateBackup({ ...sampleBackup, data: { ...sampleBackup.data, todos: [sampleBackup.data.todos[0], sampleBackup.data.todos[0]] } })).toThrow("duplicate record IDs");
    expect(() => validateBackup({ ...sampleBackup, data: { ...sampleBackup.data, links: [{ ...sampleBackup.data.links[0], url: "javascript:alert(1)" }] } })).toThrow("invalid data");
  });

  it("rejects an invalid deletion date instead of dropping tombstones", () => {
    expect(() => validateBackup({ ...sampleBackup, data: { ...sampleBackup.data, notes: [{ ...sampleBackup.data.notes[0], deletedAt: "yesterday" }] } })).toThrow("deletion timestamp");
  });

  it("migrates a schema v1 backup to the current schema", () => {
    const oldBackup = validateBackup({ ...sampleBackup, schemaVersion: 1 });
    expect(migrateBackupToCurrentSchema(oldBackup)).toEqual({ ...oldBackup, schemaVersion: 2 });
  });

  it("rejects unsupported future data schemas", () => {
    const newerBackup = validateBackup({ ...sampleBackup, schemaVersion: 3 });
    expect(() => migrateBackupToCurrentSchema(newerBackup)).toThrow("newer version of MyHub");
  });
});
