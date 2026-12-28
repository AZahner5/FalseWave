import { assertSameOrigin, requireAdminRequest } from "@/lib/admin/auth";
import { normalizePlan, parsePlanJson } from "@/lib/admin/plan";
import { saveStoredPlan } from "@/lib/admin/plan-store";

export const runtime = "nodejs";

export async function PUT(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  const raw = await request.text();
  if (raw.length > 500_000) {
    return Response.json({ error: "Plan is too large." }, { status: 413 });
  }

  try {
    const parsed = JSON.parse(raw) as { plan?: unknown; raw?: unknown };
    const plan =
      typeof parsed.raw === "string"
        ? parsePlanJson(parsed.raw)
        : normalizePlan(parsed.plan ?? parsed);
    await saveStoredPlan(plan);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Could not save that plan." },
      { status: 400 },
    );
  }
}
