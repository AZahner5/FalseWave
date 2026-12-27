import { fetchPublishedPosts, type BufferPost } from "@/lib/admin/buffer";
import { resolveBufferApiKey } from "@/lib/admin/buffer-key";
import {
  MANUAL_REFRESH_COOLDOWN_MS,
  REFRESH_INTERVAL_MS,
  sampleDataEnabled,
} from "@/lib/admin/config";
import { SAMPLE_POSTS, SAMPLE_SNAPSHOTS } from "@/lib/admin/sample-data";
import {
  getSyncState,
  insertManualMetric,
  listManualMetrics,
  markRefreshFinished,
  markRefreshStarted,
  setNetworkMissing,
  upsertPosts,
  writeDailySnapshots,
  youtubePosts,
} from "@/lib/admin/store";
import { isKnownDeletedYoutubeId, youtubeVideoExists } from "@/lib/admin/youtube";
import { refreshFollowers, refreshFollowersIfDue } from "@/lib/admin/follower-sync";
import { sql } from "@/lib/db";

const refreshLock = globalThis as unknown as { adminRefresh?: Promise<void> };

export type RefreshResult = {
  ok: boolean;
  skipped?: boolean;
  error?: string;
  cooldownMs?: number;
};

async function seedSampleSnapshots(): Promise<void> {
  for (const [postId, points] of Object.entries(SAMPLE_SNAPSHOTS)) {
    for (const point of points) {
      await sql(
        `insert into admin_social_snapshots (post_id, snapshot_date, metrics, captured_at)
         values ($1, $2, $3::jsonb, now())
         on conflict (post_id, snapshot_date) do update set
           metrics = excluded.metrics,
           captured_at = excluded.captured_at`,
        [postId, point.date, JSON.stringify(point.metrics)],
      );
    }
  }
}

async function markMissingYoutubePosts(): Promise<void> {
  const posts = await youtubePosts();
  for (const post of posts) {
    if (!post.youtubeVideoId) continue;
    if (isKnownDeletedYoutubeId(post.youtubeVideoId)) {
      await setNetworkMissing(post.id, true);
      continue;
    }
    const exists = await youtubeVideoExists(post.youtubeVideoId);
    if (exists === false) await setNetworkMissing(post.id, true);
    if (exists === true) await setNetworkMissing(post.id, false);
  }
}

async function persistPosts(posts: BufferPost[], requestCount: number): Promise<void> {
  await upsertPosts(posts);
  await writeDailySnapshots(posts);
  if (sampleDataEnabled()) {
    await seedSampleSnapshots();
    const existing = await listManualMetrics();
    if (existing.length === 0) {
      await insertManualMetric({
        platform: "facebook",
        label: "FALSEWAVE Page",
        url: "https://www.facebook.com/profile.php?id=61563225787760",
        metricName: "followers",
        metricValue: 86,
        recordedOn: "2026-12-27",
        notes: "Local sample entry",
      });
      await insertManualMetric({
        platform: "soundcloud",
        label: "Monsters",
        url: "https://soundcloud.com/falsewave",
        metricName: "plays",
        metricValue: 214,
        recordedOn: "2026-12-26",
        notes: "Local sample entry",
      });
    }
  }
  await markMissingYoutubePosts();
  await markRefreshFinished(true, null, requestCount);
}

export function manualCooldownRemaining(lastRefreshAt: string | null): number {
  if (!lastRefreshAt) return 0;
  return Math.max(0, MANUAL_REFRESH_COOLDOWN_MS - (Date.now() - Date.parse(lastRefreshAt)));
}

async function refreshBufferPosts(options: { manual?: boolean; force?: boolean } = {}): Promise<RefreshResult> {
  if (refreshLock.adminRefresh) {
    await refreshLock.adminRefresh;
    const state = await getSyncState();
    return { ok: Boolean(state.lastRefreshOk), skipped: true, error: state.lastError ?? undefined };
  }

  const state = await getSyncState();
  const last = state.lastRefreshAt ? Date.parse(state.lastRefreshAt) : 0;
  const age = last ? Date.now() - last : Number.POSITIVE_INFINITY;
  const hasKey = Boolean(await resolveBufferApiKey());

  if (!options.force && options.manual && last && age < MANUAL_REFRESH_COOLDOWN_MS) {
    return {
      ok: false,
      error: "Refresh is cooling down.",
      cooldownMs: MANUAL_REFRESH_COOLDOWN_MS - age,
    };
  }
  if (!options.force && !options.manual && last && age < REFRESH_INTERVAL_MS) {
    return { ok: Boolean(state.lastRefreshOk), skipped: true, error: state.lastError ?? undefined };
  }
  if (!sampleDataEnabled() && !hasKey) {
    return { ok: true, skipped: true };
  }

  const run = (async () => {
    await markRefreshStarted();
    try {
      if (sampleDataEnabled()) {
        await persistPosts(SAMPLE_POSTS, 0);
        return;
      }
      if (!(await resolveBufferApiKey())) {
        return;
      }
      const { posts, requests } = await fetchPublishedPosts();
      await persistPosts(posts, requests);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Refresh failed.";
      await markRefreshFinished(false, message, 0);
    }
  })();

  refreshLock.adminRefresh = run.finally(() => {
    refreshLock.adminRefresh = undefined;
  });
  await refreshLock.adminRefresh;

  const latest = await getSyncState();
  return { ok: Boolean(latest.lastRefreshOk), error: latest.lastError ?? undefined };
}

export async function refreshSocialAnalytics(options: { manual?: boolean; force?: boolean } = {}): Promise<RefreshResult> {
  let bufferResult: RefreshResult = { ok: true, skipped: true };
  try {
    bufferResult = await refreshBufferPosts(options);
  } catch (error) {
    bufferResult = {
      ok: false,
      error: error instanceof Error ? error.message : "Refresh failed.",
    };
  }

  try {
    await refreshFollowers({ manual: Boolean(options.manual || options.force), force: options.force });
  } catch (error) {
    console.error("follower refresh failed", error);
  }

  return bufferResult;
}

export async function refreshIfDue(): Promise<void> {
  await refreshSocialAnalytics({ manual: false });
  await refreshFollowersIfDue();
}

