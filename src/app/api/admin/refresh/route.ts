import { assertSameOrigin, requireAdminRequest } from "@/lib/admin/auth";
import { sampleDataEnabled } from "@/lib/admin/config";
import { resolveBufferApiKey } from "@/lib/admin/buffer-key";
import { refreshSocialAnalytics } from "@/lib/admin/sync";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  if (!(await resolveBufferApiKey()) && !sampleDataEnabled()) {
    return Response.json({ error: "Connect a Buffer API key first." }, { status: 409 });
  }

  const result = await refreshSocialAnalytics({ manual: true });
  if (result.cooldownMs) {
    return Response.json(
      { error: "Refresh is cooling down.", cooldownMs: result.cooldownMs },
      { status: 429 },
    );
  }
  if (!result.ok) {
    return Response.json({ error: result.error ?? "Refresh failed." }, { status: 502 });
  }
  return Response.json({ ok: true });
}
