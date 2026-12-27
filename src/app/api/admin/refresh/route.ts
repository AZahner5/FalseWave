import { assertSameOrigin, requireAdminRequest } from "@/lib/admin/auth";
import { refreshSocialAnalytics } from "@/lib/admin/sync";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  const result = await refreshSocialAnalytics({ manual: true });
  if (result.cooldownMs) {
    return Response.json({ ok: true, bufferCooldownMs: result.cooldownMs });
  }
  if (!result.ok && !result.skipped) {
    return Response.json({ ok: true, bufferError: result.error ?? "Buffer refresh failed." });
  }
  return Response.json({ ok: true });
}
