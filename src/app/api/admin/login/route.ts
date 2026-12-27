import {
  adminUnlocked,
  assertSameOrigin,
  clientIp,
  createSessionToken,
  loginRateLimited,
  recordLoginAttempt,
  sessionCookie,
  verifyAdminPassword,
} from "@/lib/admin/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  if (!(await adminUnlocked())) {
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

  const ok = await verifyAdminPassword(password);
  await recordLoginAttempt(ip, ok);
  if (!ok) {
    return Response.json({ error: "Wrong password." }, { status: 401 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": sessionCookie(await createSessionToken(), request),
    },
  });
}
