import { assertSameOrigin, requireAdminRequest } from "@/lib/admin/auth";
import { setAdminHidden } from "@/lib/admin/store";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  const { id } = await context.params;
  let hidden = true;
  try {
    const body = (await request.json()) as { hidden?: unknown };
    hidden = body.hidden !== false;
  } catch {
    return Response.json({ error: "Could not read that request." }, { status: 400 });
  }

  const updated = await setAdminHidden(id, hidden);
  if (!updated) return Response.json({ error: "Post not found." }, { status: 404 });
  return Response.json({ ok: true, hidden });
}
