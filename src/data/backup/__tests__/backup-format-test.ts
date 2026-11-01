import { BACKUP_FORMAT, parseBackup, serializeBackup, validateBackup } from "../backup-format";
import { migrateBackupToCurrentSchema } from "../backup-migrations";

const sampleBackup = {
  format: BACKUP_FORMAT,
  formatVersion: 1,
  schemaVersion: 4,
  dataRevision: 8,
  appVersion: "1.0.0",
  exportedAt: "2026-10-31T10:00:00.000Z",
  data: {
    todos: [{ id: "todo-1", title: "Call home", description: null, dueDate: null, dueTime: null, priority: "medium", isCompleted: false, isToday: true, isImportant: false, groupId: null, createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: null }],
    notes: [{ id: "note-1", title: "Ideas", content: "Keep offline", isPinned: true, groupId: null, createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: null }],
    links: [{ id: "link-1", title: "Docs", url: "https://reactnative.dev", description: null, isFavorite: false, groupId: null, createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: "2026-10-30T11:00:00.000Z" }],
    groups: [{ id: "group-1", name: "Work", color: "#2563EB", feature: "todo", createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: null }],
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
    const { groups: _groups, ...legacyData } = sampleBackup.data;
    const oldBackup = validateBackup({
      ...sampleBackup,
      schemaVersion: 1,
      data: {
        ...legacyData,
        todos: legacyData.todos.map(({ groupId: _groupId, ...item }) => item),
        notes: legacyData.notes.map(({ groupId: _groupId, ...item }) => item),
        links: legacyData.links.map(({ groupId: _groupId, ...item }) => item),
      },
    });
    expect(migrateBackupToCurrentSchema(oldBackup)).toMatchObject({ schemaVersion: 4, data: { groups: [], todos: [{ groupId: null }] } });
  });

  it("rejects unsupported future data schemas", () => {
    const newerBackup = validateBackup({ ...sampleBackup, schemaVersion: 5 });
    expect(() => migrateBackupToCurrentSchema(newerBackup)).toThrow("newer version of MyHub");
  });

  it("defaults colors when migrating schema 3 groups", () => {
    const legacy = validateBackup({ ...sampleBackup, schemaVersion: 3, data: { ...sampleBackup.data, groups: [{ ...sampleBackup.data.groups[0], color: undefined }] } });
    expect(migrateBackupToCurrentSchema(legacy).data.groups[0]?.color).toBe("#2563EB");
  });

  it("rejects group colors that are not in the supported palette", () => {
    expect(() => validateBackup({ ...sampleBackup, data: { ...sampleBackup.data, groups: [{ ...sampleBackup.data.groups[0], color: "#123456" }] } })).toThrow("unsupported color");
  });

  it("validates grouped items and rejects cross-feature or missing groups", () => {
    const group = { id: "group-1", name: "Work", feature: "todo", createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: null };
    const grouped = { ...sampleBackup, data: { ...sampleBackup.data, groups: [group], todos: [{ ...sampleBackup.data.todos[0], groupId: group.id }] } };
    expect(validateBackup(grouped).data.todos[0]?.groupId).toBe(group.id);
    expect(() => validateBackup({ ...grouped, data: { ...grouped.data, links: [{ ...sampleBackup.data.links[0], groupId: group.id }] } })).toThrow("incompatible group");
    expect(() => validateBackup({ ...grouped, data: { ...grouped.data, groups: [{ ...group, id: "other" }] } })).toThrow("missing or incompatible group");
  });

  it("rejects duplicate group IDs and active names", () => {
    const group = { id: "group-1", name: "Work", feature: "todo", createdAt: "2026-10-30T10:00:00.000Z", updatedAt: "2026-10-30T10:00:00.000Z", deletedAt: null };
    expect(() => validateBackup({ ...sampleBackup, data: { ...sampleBackup.data, groups: [group, group] } })).toThrow("duplicate group IDs");
    expect(() => validateBackup({ ...sampleBackup, data: { ...sampleBackup.data, groups: [group, { ...group, id: "group-2", name: "work" }] } })).toThrow("duplicate active group names");
  });
});
