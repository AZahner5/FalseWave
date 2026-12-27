import {
  assertSameOrigin,
  clientIp,
  createSessionToken,
  recordSetupAttempt,
  sessionCookie,
  setupRateLimited,
} from "@/lib/admin/auth";
import { adminSessionConfigured, setupTokenConfigured, setupTokenHash } from "@/lib/admin/config";
import {
  getAdminCredentials,
  hashAdminPassword,
  passwordMeetsPolicy,
  saveAdminPassword,
  verifySha256Hex,
} from "@/lib/admin/credentials";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  if (!adminSessionConfigured() || !setupTokenConfigured()) {
    return Response.json({ error: "Password setup is locked." }, { status: 503 });
  }

  const ip = clientIp(request);
  if (await setupRateLimited(ip)) {
    return Response.json({ error: "Too many setup attempts. Try again later." }, { status: 429 });
  }

  const credentials = await getAdminCredentials();
  if (credentials.passwordHash || credentials.setupConsumedAt) {
    await recordSetupAttempt(ip, false);
    return Response.json({ error: "The setup token is no longer valid." }, { status: 409 });
  }

  let token = "";
  let password = "";
  let confirm = "";
  try {
    const body = (await request.json()) as { token?: unknown; password?: unknown; confirm?: unknown };
    token = typeof body.token === "string" ? body.token : "";
    password = typeof body.password === "string" ? body.password : "";
    confirm = typeof body.confirm === "string" ? body.confirm : "";
  } catch {
    return Response.json({ error: "Could not read that setup request." }, { status: 400 });
  }

  if (!verifySha256Hex(token, setupTokenHash())) {
    await recordSetupAttempt(ip, false);
    return Response.json({ error: "The setup token is invalid." }, { status: 401 });
  }

  if (password !== confirm) {
    await recordSetupAttempt(ip, false);
    return Response.json({ error: "Passwords do not match." }, { status: 400 });
  }

  const policyError = passwordMeetsPolicy(password);
  if (policyError) {
    await recordSetupAttempt(ip, false);
    return Response.json({ error: policyError }, { status: 400 });
  }

  await saveAdminPassword(hashAdminPassword(password));
  await recordSetupAttempt(ip, true);

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": sessionCookie(await createSessionToken(), request),
    },
  });
}
