import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { createBackupSnapshot, mergeDataFromBackup, replaceDataFromBackup, type BackupMergeConflictPolicy } from "@/data/backup/backup-service";
import { getBackupCounts, MAX_BACKUP_BYTES, parseBackup, serializeBackup, type MyHubBackup } from "@/data/backup/backup-format";

export const MAX_RECOVERY_COPIES = 5;

function timestampForFilename(value: string) {
  return value.replace(/[:.]/g, "-");
}

export function getRecoveryFileNamesToRemove(fileNames: string[], keep = MAX_RECOVERY_COPIES): string[] {
  return fileNames
    .filter((name) => name.startsWith("before-restore-") && name.endsWith(".json"))
    .sort((left, right) => right.localeCompare(left))
    .slice(Math.max(0, keep));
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

  // Keep a small rolling set so repeated restores cannot grow private storage
  // without bound. The just-created copy sorts first and is always retained.
  try {
    const recoveryFiles = directory.list().filter((entry) => entry instanceof File);
    const namesToRemove = new Set(getRecoveryFileNamesToRemove(recoveryFiles.map((entry) => entry.name)));
    for (const recoveryFile of recoveryFiles) {
      if (namesToRemove.has(recoveryFile.name)) recoveryFile.delete();
    }
  } catch {
    // The completed recovery copy remains usable even if old-copy cleanup fails.
  }
}

export async function replaceWithBackup(backup: MyHubBackup): Promise<ReturnType<typeof getBackupCounts>> {
  await createPreRestoreRecoveryCopy();
  await replaceDataFromBackup(backup);
  return getBackupCounts(backup);
}

export async function mergeBackup(
  backup: MyHubBackup,
  conflictPolicy?: BackupMergeConflictPolicy,
): Promise<ReturnType<typeof getBackupCounts>> {
  await createPreRestoreRecoveryCopy();
  await mergeDataFromBackup(backup, conflictPolicy);
  return getBackupCounts(backup);
}
