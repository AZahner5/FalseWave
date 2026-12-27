import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { sql } from "@/lib/db";
import { bufferApiKey } from "@/lib/admin/config";

const KEY_SALT = "falsewave-buffer-key-v1";

function encryptionKey(): Buffer {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() ?? "";
  if (secret.length < 16) {
    throw new Error("ADMIN_SESSION_SECRET is required to store a Buffer API key.");
  }
  return scryptSync(secret, KEY_SALT, 32);
}

export function encryptBufferKey(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptBufferKey(payload: string): string {
  const [version, ivPart, tagPart, dataPart] = payload.split(".");
  if (version !== "v1" || !ivPart || !tagPart || !dataPart) {
    throw new Error("Stored Buffer API key is unreadable.");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivPart, "base64url"));
  decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(dataPart, "base64url")), decipher.final()]).toString("utf8");
}

export async function storedBufferKeyPresent(): Promise<boolean> {
  const rows = await sql<{ encrypted_key: string | null }>(
    "select encrypted_key from admin_buffer_connection where id = 1",
  );
  return Boolean(rows[0]?.encrypted_key);
}

export async function saveEncryptedBufferKey(plain: string): Promise<void> {
  await sql(
    `update admin_buffer_connection
     set encrypted_key = $1, updated_at = now()
     where id = 1`,
    [encryptBufferKey(plain)],
  );
}

export async function clearEncryptedBufferKey(): Promise<void> {
  await sql("update admin_buffer_connection set encrypted_key = null, updated_at = now() where id = 1");
}

export async function resolveBufferApiKey(): Promise<string> {
  const rows = await sql<{ encrypted_key: string | null }>(
    "select encrypted_key from admin_buffer_connection where id = 1",
  );
  const encrypted = rows[0]?.encrypted_key;
  if (encrypted) {
    try {
      return decryptBufferKey(encrypted).trim();
    } catch {
      // Fall through to the environment key if the stored value cannot be decrypted.
    }
  }
  return bufferApiKey();
}

export async function bufferKeySource(): Promise<"stored" | "environment" | null> {
  if (await storedBufferKeyPresent()) return "stored";
  if (bufferApiKey()) return "environment";
  return null;
}
