import { downloadDriveBackup, listDriveBackups, uploadDriveBackup, validateDriveDownloadSize } from "../google-drive";
import { compressBackupForDrive, decompressDriveBackup, MAX_COMPRESSED_BACKUP_ENVELOPE_BYTES } from "../compressed-backup";

function jsonResponse(payload: unknown, status = 200, headers?: Record<string, string>) {
  return new Response(JSON.stringify(payload), { status, headers });
}

describe("Google Drive backup transport", () => {
  it("lists all pages of private MyHub snapshots", async () => {
    const fetcher = jest.fn()
      .mockResolvedValueOnce(jsonResponse({
        nextPageToken: "next-page",
        files: [{ id: "backup-1", name: "MyHub backup 1.json", modifiedTime: "2026-10-31T10:00:00Z", size: "200", appProperties: { todos: "2", notes: "1", links: "0" } }],
      }))
      .mockResolvedValueOnce(jsonResponse({ files: [{ id: "backup-2", name: "MyHub backup 2.json", appProperties: { todos: "0", notes: "0", links: "3" } }] }));

    const result = await listDriveBackups("token", fetcher as typeof fetch);

    expect(result).toHaveLength(2);
    expect(result[0]?.counts).toEqual({ todos: 2, notes: 1, links: 0 });
    expect(fetcher.mock.calls[0]?.[0]).toContain("spaces=appDataFolder");
    expect(fetcher.mock.calls[1]?.[0]).toContain("pageToken=next-page");
    expect(new URL(fetcher.mock.calls[0]?.[0] as string).searchParams.get("q")).toContain("appProperties has { key='uploadComplete' and value='true' }");
  });

  it("rejects Drive API permission failures with a reconnect-oriented error", async () => {
    await expect(listDriveBackups("token", (async () => new Response("", { status: 403 })) as typeof fetch))
      .rejects.toThrow("did not grant MyHub permission");
  });

  it("only reports an uploaded backup after the server copy matches and is finalized", async () => {
    const json = "{\"format\":\"myhub-data-backup\"}";
    const drivePayload = compressBackupForDrive(json);
    const fetcher = jest.fn()
      .mockResolvedValueOnce(new Response(null, { status: 200, headers: { Location: "https://upload.example/resumable" } }))
      .mockResolvedValueOnce(jsonResponse({ id: "backup-1", name: "backup.json", size: String(json.length) }))
      .mockResolvedValueOnce(new Response(drivePayload, { status: 200 }))
      .mockResolvedValueOnce(jsonResponse({ id: "backup-1", appProperties: { uploadComplete: "true" } }));

    const result = await uploadDriveBackup("token", json, { todos: 1, notes: 2, links: 3 }, "2026-10-31T10:00:00.000Z", fetcher as typeof fetch);

    expect(result.id).toBe("backup-1");
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(fetcher.mock.calls[1]?.[1]).toMatchObject({ method: "PUT", body: drivePayload });
    expect(fetcher.mock.calls[3]?.[1]).toMatchObject({ method: "PATCH" });
  });

  it("does not finalize an upload when the downloaded server content differs", async () => {
    const fetcher = jest.fn()
      .mockResolvedValueOnce(new Response(null, { status: 200, headers: { Location: "https://upload.example/resumable" } }))
      .mockResolvedValueOnce(jsonResponse({ id: "backup-1" }))
      .mockResolvedValueOnce(new Response("corrupt", { status: 200 }));

    await expect(uploadDriveBackup("token", "expected", { todos: 0, notes: 0, links: 0 }, "2026-10-31T10:00:00.000Z", fetcher as typeof fetch)).rejects.toThrow("did not match");
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(fetcher.mock.calls[3]?.[1]).toMatchObject({ method: "DELETE" });
  });

  it("cancels a resumable session when the content upload fails", async () => {
    const fetcher = jest.fn()
      .mockResolvedValueOnce(new Response(null, { status: 200, headers: { Location: "https://upload.example/resumable" } }))
      .mockResolvedValueOnce(new Response("", { status: 500 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(uploadDriveBackup("token", "expected", { todos: 0, notes: 0, links: 0 }, "2026-10-31T10:00:00.000Z", fetcher as typeof fetch))
      .rejects.toThrow("HTTP 500");
    expect(fetcher.mock.calls[2]?.[1]).toMatchObject({ method: "DELETE" });
  });

  it("downloads backups and reports authorization errors clearly", async () => {
    await expect(downloadDriveBackup("token", "backup-1", async () => "backup-json")).resolves.toBe("backup-json");
    await expect(downloadDriveBackup("token", "backup-1", async () => { throw new Error("response has status: 401"); }))
      .rejects.toThrow("Reconnect your account");
  });

  it("rejects oversized downloads using a byte limit", () => {
    expect(() => validateDriveDownloadSize(MAX_COMPRESSED_BACKUP_ENVELOPE_BYTES + 1))
      .toThrow("too large to download safely");
  });

  it("compresses Drive payloads and reads earlier uncompressed backups", () => {
    const json = JSON.stringify({ format: "myhub-data-backup", data: { notes: ["💡".repeat(100)] } });
    const compressed = compressBackupForDrive(json);
    expect(compressed.length).toBeLessThan(json.length);
    expect(decompressDriveBackup(compressed)).toBe(json);
    expect(decompressDriveBackup(json)).toBe(json);
  });

  it("rejects malformed and unsupported compressed backups", () => {
    expect(() => decompressDriveBackup(JSON.stringify({ format: "myhub-compressed-backup", version: 99, encoding: "gzip+base64", payload: "" }))).toThrow(/not supported/);
  });
});
