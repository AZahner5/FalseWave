import { sql } from "@/lib/db";
import { pacificDate } from "@/lib/admin/config";
import { FOLLOWER_PLATFORMS, type FollowerPlatform } from "@/lib/admin/followers";

export type FollowerRecord = {
  platform: FollowerPlatform;
  count: number | null;
  approximate: boolean;
  source: "auto" | "manual" | "seed" | null;
  recordedOn: string | null;
  recordedAt: string | null;
  lastAttemptAt: string | null;
  lastAttemptOk: boolean | null;
  lastError: string | null;
  history: Array<{ date: string; count: number }>;
};

export type FollowerSyncState = {
  lastRefreshAt: string | null;
  lastRefreshOk: boolean | null;
  lastError: string | null;
};

function iso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return value;
}

function dateOnly(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

export async function ensureFollowerRows(): Promise<void> {
  for (const platform of FOLLOWER_PLATFORMS) {
    await sql("insert into admin_follower_counts (platform) values ($1) on conflict (platform) do nothing", [platform]);
  }
}

export async function listFollowerRecords(): Promise<FollowerRecord[]> {
  await ensureFollowerRows();
  const rows = await sql<{
    platform: FollowerPlatform;
    count: number | null;
    approximate: boolean;
    source: "auto" | "manual" | "seed" | null;
    recorded_on: string | Date | null;
    recorded_at: string | Date | null;
    last_attempt_at: string | Date | null;
    last_attempt_ok: boolean | null;
    last_error: string | null;
  }>(
    `select platform, count, approximate, source, recorded_on, recorded_at, last_attempt_at, last_attempt_ok, last_error
     from admin_follower_counts`,
  );
  const snapshots = await sql<{ platform: FollowerPlatform; snapshot_date: string | Date; count: number }>(
    `select platform, snapshot_date, count from admin_follower_snapshots order by snapshot_date asc`,
  );
  const history: Record<string, Array<{ date: string; count: number }>> = {};
  for (const row of snapshots) {
    history[row.platform] ??= [];
    history[row.platform].push({ date: dateOnly(row.snapshot_date) ?? "", count: Number(row.count) });
  }
  const byPlatform = new Map(rows.map((row) => [row.platform, row]));
  return FOLLOWER_PLATFORMS.map((platform) => {
    const row = byPlatform.get(platform);
    return {
      platform,
      count: row?.count == null ? null : Number(row.count),
      approximate: Boolean(row?.approximate),
      source: row?.source ?? null,
      recordedOn: dateOnly(row?.recorded_on ?? null),
      recordedAt: iso(row?.recorded_at ?? null),
      lastAttemptAt: iso(row?.last_attempt_at ?? null),
      lastAttemptOk: row?.last_attempt_ok ?? null,
      lastError: row?.last_error ?? null,
      history: history[platform] ?? [],
    };
  });
}

export async function saveFollowerCount(input: {
  platform: FollowerPlatform;
  count: number;
  approximate: boolean;
  source: "auto" | "manual" | "seed";
  recordedOn?: string;
}): Promise<void> {
  const recordedOn = input.recordedOn ?? pacificDate();
  await sql(
    `insert into admin_follower_counts (
       platform, count, approximate, source, recorded_on, recorded_at, last_attempt_at, last_attempt_ok, last_error
     ) values ($1,$2,$3,$4,$5, now(), now(), true, null)
     on conflict (platform) do update set
       count = excluded.count,
       approximate = excluded.approximate,
       source = excluded.source,
       recorded_on = excluded.recorded_on,
       recorded_at = excluded.recorded_at,
       last_attempt_at = excluded.last_attempt_at,
       last_attempt_ok = true,
       last_error = null`,
    [input.platform, input.count, input.approximate, input.source, recordedOn],
  );
  await sql(
    `insert into admin_follower_snapshots (platform, snapshot_date, count, approximate, source, captured_at)
     values ($1,$2,$3,$4,$5, now())
     on conflict (platform, snapshot_date) do update set
       count = excluded.count,
       approximate = excluded.approximate,
       source = excluded.source,
       captured_at = excluded.captured_at`,
    [input.platform, recordedOn, input.count, input.approximate, input.source],
  );
}

export async function markFollowerFetchFailed(platform: FollowerPlatform, error: string): Promise<void> {
  await sql(
    `insert into admin_follower_counts (platform, last_attempt_at, last_attempt_ok, last_error)
     values ($1, now(), false, $2)
     on conflict (platform) do update set
       last_attempt_at = now(),
       last_attempt_ok = false,
       last_error = excluded.last_error`,
    [platform, error],
  );
}

export async function getFollowerSyncState(): Promise<FollowerSyncState> {
  const rows = await sql<{
    last_refresh_at: string | Date | null;
    last_refresh_ok: boolean | null;
    last_error: string | null;
  }>("select last_refresh_at, last_refresh_ok, last_error from admin_follower_sync where id = 1");
  const row = rows[0];
  return {
    lastRefreshAt: iso(row?.last_refresh_at ?? null),
    lastRefreshOk: row?.last_refresh_ok ?? null,
    lastError: row?.last_error ?? null,
  };
}

export async function markFollowerSyncFinished(ok: boolean, error: string | null): Promise<void> {
  await sql(
    `update admin_follower_sync
     set last_refresh_at = now(), last_refresh_ok = $1, last_error = $2
     where id = 1`,
    [ok, error],
  );
}
