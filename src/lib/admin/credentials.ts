import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db";

export type AdminCredentials = {
  passwordHash: string | null;
  sessionVersion: number;
  passwordSetAt: string | null;
  setupConsumedAt: string | null;
};

function iso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return value;
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function verifySha256Hex(value: string, expectedHash: string): boolean {
  const expected = expectedHash.trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(expected) || value.length === 0 || value.length > 512) {
    return false;
  }
  const actual = Buffer.from(sha256Hex(value), "hex");
  const wanted = Buffer.from(expected, "hex");
  return actual.length === wanted.length && timingSafeEqual(actual, wanted);
}

export function hashAdminPassword(password: string): string {
  const n = 16384;
  const r = 8;
  const p = 1;
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 32, { N: n, r, p });
  return `scrypt$${n}$${r}$${p}$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export function verifyScryptHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (![n, r, p].every((value) => Number.isInteger(value) && value > 0)) return false;
  try {
    const salt = Buffer.from(parts[4], "base64url");
    const expected = Buffer.from(parts[5], "base64url");
    const actual = scryptSync(password, salt, 32, { N: n, r, p });
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function passwordMeetsPolicy(password: string): string | null {
  if (password.length < 12) return "Use at least 12 characters.";
  if (password.length > 256) return "Password is too long.";
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Use letters and at least one number.";
  }
  return null;
}

export async function getAdminCredentials(): Promise<AdminCredentials> {
  const rows = await sql<{
    password_hash: string | null;
    session_version: number;
    password_set_at: string | Date | null;
    setup_consumed_at: string | Date | null;
  }>("select password_hash, session_version, password_set_at, setup_consumed_at from admin_credentials where id = 1");
  const row = rows[0];
  return {
    passwordHash: row?.password_hash ?? null,
    sessionVersion: Number(row?.session_version ?? 1),
    passwordSetAt: iso(row?.password_set_at ?? null),
    setupConsumedAt: iso(row?.setup_consumed_at ?? null),
  };
}

export async function saveAdminPassword(passwordHash: string): Promise<number> {
  const rows = await sql<{ session_version: number }>(
    `update admin_credentials
     set password_hash = $1,
         session_version = session_version + 1,
         password_set_at = now(),
         setup_consumed_at = coalesce(setup_consumed_at, now())
     where id = 1
     returning session_version`,
    [passwordHash],
  );
  return Number(rows[0]?.session_version ?? 1);
}

export async function passwordFingerprint(): Promise<string> {
  const credentials = await getAdminCredentials();
  if (credentials.passwordHash) return sha256Hex(`db:${credentials.passwordHash}`);
  const envHash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? "";
  if (envHash) return sha256Hex(`env-hash:${envHash}`);
  const envPassword = process.env.ADMIN_PASSWORD ?? "";
  if (envPassword) return sha256Hex(`env-password:${envPassword}`);
  return sha256Hex("none");
}
