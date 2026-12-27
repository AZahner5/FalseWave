import { assertSameOrigin, requireAdminRequest } from "@/lib/admin/auth";
import { BufferApiError, validateBufferApiKey } from "@/lib/admin/buffer";
import {
  bufferKeySource,
  clearEncryptedBufferKey,
  saveEncryptedBufferKey,
} from "@/lib/admin/buffer-key";
import { refreshSocialAnalytics } from "@/lib/admin/sync";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;
  const source = await bufferKeySource();
  return Response.json({ connected: Boolean(source), source });
}

export async function PUT(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  let apiKey = "";
  try {
    const body = (await request.json()) as { apiKey?: unknown };
    apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  } catch {
    return Response.json({ error: "Could not read that Buffer key." }, { status: 400 });
  }

  try {
    await validateBufferApiKey(apiKey);
  } catch (error) {
    const message = error instanceof BufferApiError ? error.message : "Buffer rejected that API key.";
    return Response.json({ error: message }, { status: 400 });
  }

  await saveEncryptedBufferKey(apiKey);
  const refresh = await refreshSocialAnalytics({ force: true });
  return Response.json({
    ok: true,
    connected: true,
    source: "stored",
    refreshed: refresh.ok,
    refreshError: refresh.ok ? null : refresh.error ?? "Refresh failed.",
  });
}

export async function DELETE(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  await clearEncryptedBufferKey();
  const source = await bufferKeySource();
  return Response.json({ ok: true, connected: Boolean(source), source });
}
