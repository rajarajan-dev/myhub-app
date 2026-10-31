import { Gunzip, gzipSync, strFromU8, strToU8 } from "fflate";
import { getUtf8ByteLength } from "@/data/validation";
import { MAX_BACKUP_BYTES } from "@/data/backup/backup-format";

const ENVELOPE_FORMAT = "myhub-compressed-backup";
const ENVELOPE_VERSION = 1;
export const MAX_COMPRESSED_BACKUP_ENVELOPE_BYTES = Math.ceil((MAX_BACKUP_BYTES + 65_536) * 4 / 3) + 4096;
const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

type CompressedEnvelope = {
  format: typeof ENVELOPE_FORMAT;
  version: typeof ENVELOPE_VERSION;
  encoding: "gzip+base64";
  payload: string;
};

function encodeBase64(bytes: Uint8Array): string {
  let result = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index] ?? 0;
    const second = bytes[index + 1];
    const third = bytes[index + 2];
    result += BASE64[first >> 2];
    result += BASE64[((first & 3) << 4) | ((second ?? 0) >> 4)];
    result += second === undefined ? "=" : BASE64[((second & 15) << 2) | ((third ?? 0) >> 6)];
    result += third === undefined ? "=" : BASE64[third & 63];
  }
  return result;
}

function decodeBase64(value: string): Uint8Array {
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    throw new Error("The compressed backup data is malformed.");
  }
  const outputLength = value.length === 0 ? 0 : value.length / 4 * 3 - (value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0);
  const output = new Uint8Array(outputLength);
  let outputIndex = 0;
  for (let index = 0; index < value.length; index += 4) {
    const a = BASE64.indexOf(value[index]!);
    const b = BASE64.indexOf(value[index + 1]!);
    const c = value[index + 2] === "=" ? 0 : BASE64.indexOf(value[index + 2]!);
    const d = value[index + 3] === "=" ? 0 : BASE64.indexOf(value[index + 3]!);
    if (outputIndex < outputLength) output[outputIndex++] = (a << 2) | (b >> 4);
    if (outputIndex < outputLength) output[outputIndex++] = ((b & 15) << 4) | (c >> 2);
    if (outputIndex < outputLength) output[outputIndex++] = ((c & 3) << 6) | d;
  }
  return output;
}

export function compressBackupForDrive(json: string): string {
  if (getUtf8ByteLength(json) > MAX_BACKUP_BYTES) throw new Error("This backup is too large to upload safely.");
  const envelope: CompressedEnvelope = {
    format: ENVELOPE_FORMAT,
    version: ENVELOPE_VERSION,
    encoding: "gzip+base64",
    payload: encodeBase64(gzipSync(strToU8(json))),
  };
  return JSON.stringify(envelope);
}

export function decompressDriveBackup(payload: string): string {
  if (getUtf8ByteLength(payload) > MAX_COMPRESSED_BACKUP_ENVELOPE_BYTES) throw new Error("This Drive backup is too large to download safely.");
  let envelope: unknown;
  try {
    envelope = JSON.parse(payload) as unknown;
  } catch {
    // Backups created before compression are plain versioned JSON.
    if (getUtf8ByteLength(payload) <= MAX_BACKUP_BYTES) return payload;
    throw new Error("This Drive backup is too large or malformed.");
  }
  if (typeof envelope !== "object" || envelope === null || !("format" in envelope) || envelope.format !== ENVELOPE_FORMAT) {
    if (getUtf8ByteLength(payload) <= MAX_BACKUP_BYTES) return payload;
    throw new Error("This Drive backup is too large or malformed.");
  }
  const value = envelope as Partial<CompressedEnvelope>;
  if (value.version !== ENVELOPE_VERSION || value.encoding !== "gzip+base64" || typeof value.payload !== "string") {
    throw new Error("This compressed backup version is not supported.");
  }
  const compressed = decodeBase64(value.payload);
  if (compressed.length < 18) throw new Error("The compressed backup is incomplete.");
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  let finished = false;
  const gunzip = new Gunzip((chunk, final) => {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BACKUP_BYTES) throw new Error("The expanded backup is too large to restore safely.");
    chunks.push(chunk.slice());
    finished ||= final;
  });
  gunzip.push(compressed, true);
  if (!finished) throw new Error("The compressed backup is incomplete.");
  const uncompressed = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    uncompressed.set(chunk, offset);
    offset += chunk.length;
  }
  return strFromU8(uncompressed);
}
