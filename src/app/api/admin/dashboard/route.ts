import { requireAdminRequest } from "@/lib/admin/auth";
import { bufferApiKey, formatPacific, platformLabel, sampleDataEnabled } from "@/lib/admin/config";
import { DISPLAY_METRICS, metricValue } from "@/lib/admin/metrics";
import { listManualMetrics, listPosts, listSnapshots, getSyncState } from "@/lib/admin/store";
import { manualCooldownRemaining, refreshIfDue } from "@/lib/admin/sync";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  await refreshIfDue();

  const [posts, snapshots, manual, sync] = await Promise.all([
    listPosts(),
    listSnapshots(),
    listManualMetrics(),
    getSyncState(),
  ]);

  const visible = posts.filter((post) => !post.adminHidden && !post.networkMissing);
  const platforms = ["youtube", "instagram", "tiktok"] as const;
  const totals = platforms.map((platform) => {
    const platformPosts = visible.filter((post) => post.platform === platform);
    const sums: Record<string, number> = { posts: platformPosts.length };
    for (const type of DISPLAY_METRICS) {
      const values = platformPosts
        .map((post) => metricValue(post.metrics, type))
        .filter((value): value is number => value !== null);
      if (values.length === 0) continue;
      sums[type] =
        type === "engagementRate" || type === "averageTimeWatched"
          ? values.reduce((sum, value) => sum + value, 0) / values.length
          : values.reduce((sum, value) => sum + value, 0);
    }
    return { platform, label: platformLabel(platform), totals: sums };
  });

  return Response.json({
    bufferConfigured: Boolean(bufferApiKey()) || sampleDataEnabled(),
    sampleData: sampleDataEnabled(),
    lastRefreshAt: sync.lastRefreshAt,
    lastRefreshLabel: formatPacific(sync.lastRefreshAt),
    lastRefreshOk: sync.lastRefreshOk,
    lastError: sync.lastError,
    cooldownMs: manualCooldownRemaining(sync.lastRefreshAt),
    totals,
    posts: posts.map((post) => ({
      ...post,
      snapshots: snapshots[post.id] ?? [],
    })),
    manual,
  });
}
