import { assertSameOrigin, requireAdminRequest } from "@/lib/admin/auth";
import { FOLLOWER_PLATFORMS, type FollowerPlatform } from "@/lib/admin/followers";
import { saveFollowerCount } from "@/lib/admin/follower-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  let platform = "";
  let count = Number.NaN;
  let recordedOn = "";
  try {
    const body = (await request.json()) as { platform?: unknown; count?: unknown; recordedOn?: unknown };
    platform = typeof body.platform === "string" ? body.platform : "";
    count = typeof body.count === "number" ? body.count : Number(body.count);
    recordedOn = typeof body.recordedOn === "string" ? body.recordedOn.trim() : "";
  } catch {
    return Response.json({ error: "Could not read that follower count." }, { status: 400 });
  }

  if (!FOLLOWER_PLATFORMS.includes(platform as FollowerPlatform)) {
    return Response.json({ error: "Choose a supported platform." }, { status: 400 });
  }
  if (!Number.isInteger(count) || count < 0) {
    return Response.json({ error: "Enter a whole follower count of 0 or more." }, { status: 400 });
  }
  if (recordedOn && !/^\d{4}-\d{2}-\d{2}$/.test(recordedOn)) {
    return Response.json({ error: "Enter a date as YYYY-MM-DD." }, { status: 400 });
  }

  await saveFollowerCount({
    platform: platform as FollowerPlatform,
    count,
    approximate: false,
    source: "manual",
    recordedOn: recordedOn || undefined,
  });
  return Response.json({ ok: true });
}
