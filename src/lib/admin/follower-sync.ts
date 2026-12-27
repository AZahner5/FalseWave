import { REFRESH_INTERVAL_MS } from "@/lib/admin/config";
import {
  fetchSoundcloudFollowers,
  fetchTiktokFollowers,
  fetchYoutubeFollowers,
} from "@/lib/admin/followers";
import {
  getFollowerSyncState,
  markFollowerFetchFailed,
  markFollowerSyncFinished,
  saveFollowerCount,
} from "@/lib/admin/follower-store";

const followerLock = globalThis as unknown as { adminFollowerRefresh?: Promise<void> };

export async function refreshFollowers(options: { manual?: boolean; force?: boolean } = {}): Promise<void> {
  if (followerLock.adminFollowerRefresh) {
    await followerLock.adminFollowerRefresh;
    return;
  }

  const state = await getFollowerSyncState();
  const last = state.lastRefreshAt ? Date.parse(state.lastRefreshAt) : 0;
  const age = last ? Date.now() - last : Number.POSITIVE_INFINITY;
  if (!options.force && !options.manual && last && age < REFRESH_INTERVAL_MS) {
    return;
  }

  const run = (async () => {
    const results = await Promise.all([
      fetchYoutubeFollowers().then((result) => ({ platform: "youtube" as const, result })),
      fetchTiktokFollowers().then((result) => ({ platform: "tiktok" as const, result })),
      fetchSoundcloudFollowers().then((result) => ({ platform: "soundcloud" as const, result })),
    ]);

    const errors: string[] = [];
    for (const { platform, result } of results) {
      if (result.ok) {
        await saveFollowerCount({
          platform,
          count: result.count,
          approximate: result.approximate,
          source: "auto",
        });
      } else {
        errors.push(`${platform}: ${result.error}`);
        await markFollowerFetchFailed(platform, result.error);
      }
    }

    await markFollowerSyncFinished(errors.length === 0, errors.length ? errors.join(" ") : null);
  })();

  followerLock.adminFollowerRefresh = run.finally(() => {
    followerLock.adminFollowerRefresh = undefined;
  });
  await followerLock.adminFollowerRefresh;
}

export async function refreshFollowersIfDue(): Promise<void> {
  await refreshFollowers({ manual: false });
}
