import { requireAdminRequest } from "@/lib/admin/auth";
import { formatPacific, platformLabel, sampleDataEnabled } from "@/lib/admin/config";
import { bufferKeySource } from "@/lib/admin/buffer-key";
import { DISPLAY_METRICS, metricValue } from "@/lib/admin/metrics";
import { listManualMetrics, listPosts, listSnapshots, getSyncState } from "@/lib/admin/store";
import { listFollowerRecords, getFollowerSyncState } from "@/lib/admin/follower-store";
import { followerLabel } from "@/lib/admin/followers";
import { refreshFollowersIfDue } from "@/lib/admin/follower-sync";
import { manualCooldownRemaining, refreshIfDue } from "@/lib/admin/sync";
import { loadAdminPlan } from "@/lib/admin/plan-store";
import { markNextRelease, mergeUpcomingItems } from "@/lib/admin/plan";
import { getUpcomingSyncState, listUpcomingPosts } from "@/lib/admin/upcoming-store";
import { pacificDate } from "@/lib/admin/config";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const denied = await requireAdminRequest(request);
  if (denied) return denied;

  await refreshIfDue();
  await refreshFollowersIfDue();

  const [posts, snapshots, manual, sync, keySource, followers, followerSync, planState, upcomingPosts, upcomingSync] =
    await Promise.all([
      listPosts(),
      listSnapshots(),
      listManualMetrics(),
      getSyncState(),
      bufferKeySource(),
      listFollowerRecords(),
      getFollowerSyncState(),
      loadAdminPlan(),
      listUpcomingPosts(),
      getUpcomingSyncState(),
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
    bufferConfigured: Boolean(keySource) || sampleDataEnabled() || posts.length > 0,
    bufferConnected: Boolean(keySource) || sampleDataEnabled(),
    bufferKeySource: keySource,
    sampleData: sampleDataEnabled(),
    lastRefreshAt: sync.lastRefreshAt,
    lastRefreshLabel: formatPacific(sync.lastRefreshAt),
    lastRefreshOk: sync.lastRefreshOk,
    lastError: sync.lastError === "BUFFER_API_KEY is not set." ? null : sync.lastError,
    cooldownMs: manualCooldownRemaining(sync.lastRefreshAt),
    totals,
    posts: posts.map((post) => ({
      ...post,
      snapshots: snapshots[post.id] ?? [],
    })),
    manual,
    followers: followers.map((item) => ({
      ...item,
      label: followerLabel(item.platform),
      stale: item.lastAttemptOk === false,
      manual: item.source === "manual" || item.source === "seed",
    })),
    followerRefreshLabel: formatPacific(followerSync.lastRefreshAt),
    followerRefreshError: followerSync.lastError,
    plan: planState.plan
      ? {
          ...planState.plan,
          releases: markNextRelease(planState.plan.releases, pacificDate()),
        }
      : null,
    planSource: planState.source,
    planError: planState.error,
    upcoming: mergeUpcomingItems(upcomingPosts, planState.plan),
    upcomingStale: upcomingSync.lastRefreshOk === false,
    upcomingError: upcomingSync.lastError,
    upcomingRefreshLabel: formatPacific(upcomingSync.lastRefreshAt),
  });
}
