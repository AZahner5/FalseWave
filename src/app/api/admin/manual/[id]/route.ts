import { assertSameOrigin, requireAdminRequest } from "@/lib/admin/auth";
import { deleteManualMetric } from "@/lib/admin/store";

export const runtime = "nodejs";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  const { id } = await context.params;
  if (!/^\d+$/.test(id)) return Response.json({ error: "Entry not found." }, { status: 404 });
  const deleted = await deleteManualMetric(id);
  if (!deleted) return Response.json({ error: "Entry not found." }, { status: 404 });
  return Response.json({ ok: true });
}
