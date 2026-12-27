import { sql } from "@/lib/db";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 20;
const hits = new Map<string, number[]>();

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "local";
}

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 5 || email.length > 254) return null;
  if (!EMAIL_RE.test(email)) return null;
  return email;
}

export async function POST(request: Request) {
  if (rateLimited(clientKey(request))) {
    return Response.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return Response.json({ error: "Send the signup as JSON." }, { status: 415 });
  }

  const raw = await request.text();
  if (raw.length > 2000) {
    return Response.json({ error: "Request is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Could not read that signup." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Could not read that signup." }, { status: 400 });
  }

  const payload = body as { email?: unknown; company?: unknown };
  if (typeof payload.company === "string" && payload.company.trim() !== "") {
    return Response.json({ ok: true, status: "subscribed" });
  }

  const email = normalizeEmail(payload.email);
  if (!email) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  try {
    const inserted = await sql<{ id: string }>(
      "insert into subscribers (email) values ($1) on conflict (email) do nothing returning id",
      [email],
    );
    if (inserted.length === 0) {
      return Response.json({ ok: true, status: "already" });
    }
    return Response.json({ ok: true, status: "subscribed" });
  } catch {
    return Response.json({ error: "Could not save that signup. Try again." }, { status: 500 });
  }
}
