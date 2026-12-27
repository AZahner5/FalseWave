import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import {
  LOGIN_MAX_FAILURES,
  LOGIN_WINDOW_MS,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  adminAuthConfigured,
  adminPasswordConfigured,
  adminSessionConfigured,
} from "@/lib/admin/config";

type SessionPayload = {
  v: 1;
  exp: number;
  nonce: string;
};

function sessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET?.trim() ?? "";
}

function encode(value: string): string {
  return Buffer.from(value).toString("base64url");
}

function decode(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function sign(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    timingSafeEqual(left, left);
    return false;
  }
  return timingSafeEqual(left, right);
}

function hashPassword(password: string, salt: Buffer, n: number, r: number, p: number): Buffer {
  return scryptSync(password, salt, 32, { N: n, r, p });
}

export function verifyAdminPassword(password: string): boolean {
  if (!adminPasswordConfigured() || password.length === 0 || password.length > 256) {
    return false;
  }

  const storedHash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? "";
  if (storedHash) {
    const parts = storedHash.split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") return false;
    const n = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    if (![n, r, p].every((value) => Number.isInteger(value) && value > 0)) return false;
    try {
      const salt = Buffer.from(parts[4], "base64url");
      const expected = Buffer.from(parts[5], "base64url");
      const actual = hashPassword(password, salt, n, r, p);
      return expected.length === actual.length && timingSafeEqual(expected, actual);
    } catch {
      return false;
    }
  }

  const stored = process.env.ADMIN_PASSWORD ?? "";
  const left = createHmac("sha256", "falsewave-admin-password").update(password).digest();
  const right = createHmac("sha256", "falsewave-admin-password").update(stored).digest();
  return timingSafeEqual(left, right);
}

export function createSessionToken(): string {
  const payload: SessionPayload = {
    v: 1,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    nonce: randomBytes(16).toString("base64url"),
  };
  const encoded = encode(JSON.stringify(payload));
  return `${encoded}.${sign(encoded)}`;
}

export function readSessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !adminSessionConfigured()) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  if (!safeEqual(signature, sign(encoded))) return null;
  try {
    const payload = JSON.parse(decode(encoded)) as SessionPayload;
    if (payload.v !== 1 || typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "local";
}

export function requestIsSecure(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto) return proto === "https";
  return new URL(request.url).protocol === "https:";
}

export function sessionCookie(token: string, request: Request, maxAge = SESSION_TTL_SECONDS): string {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (requestIsSecure(request)) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(request: Request): string {
  return sessionCookie("", request, 0);
}

export async function currentSession(): Promise<SessionPayload | null> {
  if (!adminAuthConfigured()) return null;
  const jar = await cookies();
  return readSessionToken(jar.get(SESSION_COOKIE)?.value);
}

export async function requireAdminRequest(request: Request): Promise<Response | null> {
  if (!adminAuthConfigured()) {
    return Response.json({ error: "Admin is locked." }, { status: 503 });
  }
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|; )${SESSION_COOKIE}=([^;]+)`));
  if (!readSessionToken(match?.[1])) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
  return null;
}

export function assertSameOrigin(request: Request): Response | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    if (host && new URL(origin).host === host) return null;
  } catch {
    // Fall through to rejection.
  }
  return Response.json({ error: "Invalid request origin." }, { status: 403 });
}

export async function loginRateLimited(ip: string): Promise<boolean> {
  const since = new Date(Date.now() - LOGIN_WINDOW_MS).toISOString();
  const rows = await sql<{ count: string }>(
    `select count(*)::text as count
     from admin_login_attempts
     where ip = $1 and succeeded = false and attempted_at >= $2`,
    [ip, since],
  );
  return Number(rows[0]?.count ?? 0) >= LOGIN_MAX_FAILURES;
}

export async function recordLoginAttempt(ip: string, succeeded: boolean): Promise<void> {
  await sql("insert into admin_login_attempts (ip, succeeded) values ($1, $2)", [ip, succeeded]);
}
