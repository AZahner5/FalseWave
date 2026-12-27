import { assertSameOrigin, requireAdminRequest } from "@/lib/admin/auth";
import { insertManualMetric } from "@/lib/admin/store";

export const runtime = "nodejs";

const PLATFORMS = new Set(["facebook", "soundcloud"]);

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Could not read that entry." }, { status: 400 });
  }

  const platform = typeof body.platform === "string" ? body.platform : "";
  const label = typeof body.label === "string" ? body.label.trim() : "";
  const metricName = typeof body.metricName === "string" ? body.metricName.trim() : "";
  const recordedOn = typeof body.recordedOn === "string" ? body.recordedOn.trim() : "";
  const url = typeof body.url === "string" && body.url.trim() ? body.url.trim() : null;
  const notes = typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : null;
  const metricValue = typeof body.metricValue === "number" ? body.metricValue : Number(body.metricValue);

  if (!PLATFORMS.has(platform)) {
    return Response.json({ error: "Choose Facebook or SoundCloud." }, { status: 400 });
  }
  if (!label || label.length > 160) {
    return Response.json({ error: "Enter a short label." }, { status: 400 });
  }
  if (!metricName || metricName.length > 80) {
    return Response.json({ error: "Enter a metric name." }, { status: 400 });
  }
  if (!Number.isFinite(metricValue)) {
    return Response.json({ error: "Enter a numeric metric value." }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(recordedOn)) {
    return Response.json({ error: "Enter a date as YYYY-MM-DD." }, { status: 400 });
  }

  await insertManualMetric({
    platform: platform as "facebook" | "soundcloud",
    label,
    url,
    metricName,
    metricValue,
    recordedOn,
    notes,
  });
  return Response.json({ ok: true });
}
