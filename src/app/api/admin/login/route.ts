import {
  assertSameOrigin,
  clientIp,
  createSessionToken,
  loginRateLimited,
  recordLoginAttempt,
  sessionCookie,
  verifyAdminPassword,
} from "@/lib/admin/auth";
import { adminAuthConfigured } from "@/lib/admin/config";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  if (!adminAuthConfigured()) {
    return Response.json({ error: "Admin is locked until the admin secret is configured." }, { status: 503 });
  }

  const ip = clientIp(request);
  if (await loginRateLimited(ip)) {
    return Response.json({ error: "Too many login attempts. Try again later." }, { status: 429 });
  }

  let password = "";
  try {
    const body = (await request.json()) as { password?: unknown };
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return Response.json({ error: "Could not read that login." }, { status: 400 });
  }

  const ok = verifyAdminPassword(password);
  await recordLoginAttempt(ip, ok);
  if (!ok) {
    return Response.json({ error: "Wrong password." }, { status: 401 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": sessionCookie(createSessionToken(), request),
    },
  });
}
