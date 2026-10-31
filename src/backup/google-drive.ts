import { compressBackupForDrive, decompressDriveBackup, MAX_COMPRESSED_BACKUP_ENVELOPE_BYTES } from "./compressed-backup";

export const GOOGLE_DRIVE_APPDATA_SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const DRIVE_API = "https://www.googleapis.com/drive/v3/files";
const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3/files";

export type DriveBackupFile = {
  id: string;
  name: string;
  modifiedTime: string;
  size: string;
  counts: { todos: number; notes: number; links: number };
};

export type DriveFetch = typeof fetch;

export class DriveBackupError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "DriveBackupError";
  }
}

async function requireOk(response: Response, operation: string): Promise<void> {
  if (response.ok) return;
  if (response.status === 401) throw new DriveBackupError("Google authorization expired. Reconnect your account and try again.", 401);
  if (response.status === 403) throw new DriveBackupError("Google Drive did not grant MyHub permission to access its backup folder.", 403);
  if (response.status === 404) throw new DriveBackupError("This backup is no longer available in Google Drive.", 404);
  throw new DriveBackupError(`Google Drive could not ${operation} (HTTP ${response.status}).`, response.status);
}

function countValue(value: string | undefined): number {
  const result = Number(value);
  return Number.isSafeInteger(result) && result >= 0 ? result : 0;
}

export async function listDriveBackups(accessToken: string, fetcher: DriveFetch = fetch): Promise<DriveBackupFile[]> {
  const files: { id: string; name: string; modifiedTime?: string; size?: string; appProperties?: Record<string, string> }[] = [];
  let pageToken: string | undefined;
  do {
    const query = new URLSearchParams({
      spaces: "appDataFolder",
      pageSize: "100",
      orderBy: "modifiedTime desc",
      q: "trashed = false and appProperties has { key='myhubBackup' and value='true' } and appProperties has { key='uploadComplete' and value='true' }",
      fields: "nextPageToken,files(id,name,modifiedTime,size,appProperties)",
    });
    if (pageToken) query.set("pageToken", pageToken);
    const response = await fetcher(`${DRIVE_API}?${query.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    await requireOk(response, "list backups");
    const payload = await response.json() as { nextPageToken?: string; files?: { id: string; name: string; modifiedTime?: string; size?: string; appProperties?: Record<string, string> }[] };
    files.push(...(payload.files ?? []));
    pageToken = payload.nextPageToken;
  } while (pageToken);

  return files.filter((file) => file.id && file.name).map((file) => ({
    id: file.id,
    name: file.name,
    modifiedTime: file.modifiedTime ?? "",
    size: file.size ?? "0",
    counts: {
      todos: countValue(file.appProperties?.todos),
      notes: countValue(file.appProperties?.notes),
      links: countValue(file.appProperties?.links),
    },
  }));
}

export async function uploadDriveBackup(
  accessToken: string,
  json: string,
  counts: DriveBackupFile["counts"],
  exportedAt: string,
  fetcher: DriveFetch = fetch,
): Promise<DriveBackupFile> {
  const filename = `MyHub backup ${exportedAt.replace(/[:.]/g, "-")}.json`;
  const drivePayload = compressBackupForDrive(json);
  const metadata = {
    name: filename,
    mimeType: "application/json",
    parents: ["appDataFolder"],
    appProperties: {
      myhubBackup: "true",
      uploadComplete: "false",
      todos: String(counts.todos),
      notes: String(counts.notes),
      links: String(counts.links),
    },
  };
  const startResponse = await fetcher(`${DRIVE_UPLOAD_API}?uploadType=resumable&fields=id,name,modifiedTime,size,appProperties`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": "application/json",
    },
    body: JSON.stringify(metadata),
  });
  await requireOk(startResponse, "start backup upload");
  const uploadUrl = startResponse.headers.get("Location");
  if (!uploadUrl) throw new DriveBackupError("Google Drive did not provide an upload URL.");

  const contentResponse = await fetcher(uploadUrl, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: drivePayload,
  });
  await requireOk(contentResponse, "upload backup data");
  const uploaded = await contentResponse.json() as { id?: string; name?: string; modifiedTime?: string; size?: string; appProperties?: Record<string, string> };
  if (!uploaded.id) throw new DriveBackupError("Google Drive completed the upload without returning a backup ID.");

  const verifyResponse = await fetcher(`${DRIVE_API}/${encodeURIComponent(uploaded.id)}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await requireOk(verifyResponse, "verify backup contents");
  if ((await verifyResponse.text()) !== drivePayload) {
    throw new DriveBackupError("The uploaded backup did not match the local snapshot. The previous backups are unchanged.");
  }

  const finalizeResponse = await fetcher(`${DRIVE_API}/${encodeURIComponent(uploaded.id)}?fields=id,name,modifiedTime,size,appProperties`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ appProperties: { ...metadata.appProperties, uploadComplete: "true" } }),
  });
  await requireOk(finalizeResponse, "verify the uploaded backup");
  const finalized = await finalizeResponse.json() as typeof uploaded;
  if (finalized.appProperties?.uploadComplete !== "true") {
    throw new DriveBackupError("Google Drive did not confirm the uploaded backup. Your previous backups are unchanged.");
  }

  return {
    id: uploaded.id,
    name: finalized.name ?? uploaded.name ?? filename,
    modifiedTime: finalized.modifiedTime ?? uploaded.modifiedTime ?? exportedAt,
    size: finalized.size ?? uploaded.size ?? String(drivePayload.length),
    counts,
  };
}

export async function downloadDriveBackup(accessToken: string, fileId: string, fetcher: DriveFetch = fetch): Promise<string> {
  const response = await fetcher(`${DRIVE_API}/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await requireOk(response, "download backup");
  const contentLength = Number(response.headers.get("Content-Length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_COMPRESSED_BACKUP_ENVELOPE_BYTES) {
    throw new DriveBackupError("This backup is too large to download safely.");
  }
  const contents = await response.text();
  if (contents.length > MAX_COMPRESSED_BACKUP_ENVELOPE_BYTES) {
    throw new DriveBackupError("This backup is too large to download safely.");
  }
  return decompressDriveBackup(contents);
}
