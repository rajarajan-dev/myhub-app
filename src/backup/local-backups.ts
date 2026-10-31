import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { createBackupSnapshot, mergeDataFromBackup, replaceDataFromBackup } from "@/data/backup/backup-service";
import { getBackupCounts, MAX_BACKUP_BYTES, parseBackup, serializeBackup, type MyHubBackup } from "@/data/backup/backup-format";

function timestampForFilename(value: string) {
  return value.replace(/[:.]/g, "-");
}

export async function exportBackupFile(): Promise<void> {
  const backup = await createBackupSnapshot();
  const file = new File(Paths.cache, `myhub-backup-${timestampForFilename(backup.exportedAt)}.json`);
  await file.write(serializeBackup(backup));
  if (!(await Sharing.isAvailableAsync())) throw new Error("File sharing is unavailable on this device.");
  await Sharing.shareAsync(file.uri, { mimeType: "application/json", dialogTitle: "Export MyHub backup" });
}

export async function chooseBackupFile(): Promise<{ backup: MyHubBackup; canceled: false } | { backup: null; canceled: true }> {
  const picked = await File.pickFileAsync({ mimeTypes: ["application/json", ".json"] });
  if (picked.canceled) return { backup: null, canceled: true };
  const info = picked.result.info();
  if (info.size !== undefined && info.size > MAX_BACKUP_BYTES) throw new Error("This backup is too large to import safely.");
  return { backup: parseBackup(await picked.result.text()), canceled: false };
}

export async function createPreRestoreRecoveryCopy(): Promise<void> {
  const backup = await createBackupSnapshot();
  const directory = new Directory(Paths.document, "myhub-recovery");
  directory.create({ intermediates: true, idempotent: true });
  const file = new File(directory, `before-restore-${timestampForFilename(backup.exportedAt)}.json`);
  await file.write(serializeBackup(backup));
}

export async function replaceWithBackup(backup: MyHubBackup): Promise<ReturnType<typeof getBackupCounts>> {
  await createPreRestoreRecoveryCopy();
  await replaceDataFromBackup(backup);
  return getBackupCounts(backup);
}

export async function mergeBackup(backup: MyHubBackup): Promise<ReturnType<typeof getBackupCounts>> {
  await createPreRestoreRecoveryCopy();
  await mergeDataFromBackup(backup);
  return getBackupCounts(backup);
}
