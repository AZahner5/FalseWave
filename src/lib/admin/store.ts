import { sql } from "@/lib/db";
import { pacificDate } from "@/lib/admin/config";
import { parseMetrics, type PostMetric } from "@/lib/admin/metrics";
import type { BufferPost } from "@/lib/admin/buffer";

export type StoredPost = {
  id: string;
  channelId: string;
  platform: string;
  via: string | null;
  body: string;
  url: string | null;
  thumbnailUrl: string | null;
  youtubeVideoId: string | null;
  publishedAt: string | null;
  metrics: PostMetric[];
  metricsUpdatedAt: string | null;
  adminHidden: boolean;
  networkMissing: boolean;
};

export type SnapshotPoint = {
  date: string;
  metrics: PostMetric[];
};

export type ManualMetric = {
  id: string;
  platform: "facebook" | "soundcloud";
  label: string;
  url: string | null;
  metricName: string;
  metricValue: number;
  recordedOn: string;
  notes: string | null;
};

export type SyncState = {
  lastRefreshAt: string | null;
  lastRefreshOk: boolean | null;
  lastError: string | null;
  lastRequestCount: number;
  refreshStartedAt: string | null;
};

type PostRow = {
  id: string;
  channel_id: string;
  platform: string;
  via: string | null;
  body: string;
  url: string | null;
  thumbnail_url: string | null;
  youtube_video_id: string | null;
  published_at: string | Date | null;
  metrics: unknown;
  metrics_updated_at: string | Date | null;
  admin_hidden: boolean;
  network_missing: boolean;
};

function iso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return value;
}

function dateOnly(value: string | Date): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function mapPost(row: PostRow): StoredPost {
  return {
    id: row.id,
    channelId: row.channel_id,
    platform: row.platform,
    via: row.via,
    body: row.body,
    url: row.url,
    thumbnailUrl: row.thumbnail_url,
    youtubeVideoId: row.youtube_video_id,
    publishedAt: iso(row.published_at),
    metrics: parseMetrics(row.metrics),
    metricsUpdatedAt: iso(row.metrics_updated_at),
    adminHidden: Boolean(row.admin_hidden),
    networkMissing: Boolean(row.network_missing),
  };
}

export async function upsertPosts(posts: BufferPost[]): Promise<void> {
  const seenAt = new Date().toISOString();
  for (const post of posts) {
    await sql(
      `insert into admin_social_posts (
         id, channel_id, platform, via, body, url, thumbnail_url, youtube_video_id,
         published_at, metrics, metrics_updated_at, last_seen_at, updated_at
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$12)
       on conflict (id) do update set
         channel_id = excluded.channel_id,
         platform = excluded.platform,
         via = excluded.via,
         body = excluded.body,
         url = excluded.url,
         thumbnail_url = excluded.thumbnail_url,
         youtube_video_id = excluded.youtube_video_id,
         published_at = excluded.published_at,
         metrics = excluded.metrics,
         metrics_updated_at = excluded.metrics_updated_at,
         last_seen_at = excluded.last_seen_at,
         updated_at = excluded.updated_at`,
      [
        post.id,
        post.channelId,
        post.platform,
        post.via,
        post.body,
        post.url,
        post.thumbnailUrl,
        post.youtubeVideoId,
        post.publishedAt,
        JSON.stringify(post.metrics),
        post.metricsUpdatedAt,
        seenAt,
      ],
    );
  }
}

export async function setNetworkMissing(postId: string, missing: boolean): Promise<void> {
  await sql("update admin_social_posts set network_missing = $2, updated_at = now() where id = $1", [postId, missing]);
}

export async function setAdminHidden(postId: string, hidden: boolean): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    "update admin_social_posts set admin_hidden = $2, updated_at = now() where id = $1 returning id",
    [postId, hidden],
  );
  return rows.length > 0;
}

export async function writeDailySnapshots(posts: BufferPost[], date = pacificDate()): Promise<void> {
  for (const post of posts) {
    await sql(
      `insert into admin_social_snapshots (post_id, snapshot_date, metrics, captured_at)
       values ($1, $2, $3::jsonb, now())
       on conflict (post_id, snapshot_date) do update set
         metrics = excluded.metrics,
         captured_at = excluded.captured_at`,
      [post.id, date, JSON.stringify(post.metrics)],
    );
  }
}

export async function listPosts(): Promise<StoredPost[]> {
  const rows = await sql<PostRow>(
    `select id, channel_id, platform, via, body, url, thumbnail_url, youtube_video_id,
            published_at, metrics, metrics_updated_at, admin_hidden, network_missing
     from admin_social_posts
     order by published_at desc nulls last, id desc`,
  );
  return rows.map(mapPost);
}

export async function listSnapshots(): Promise<Record<string, SnapshotPoint[]>> {
  const rows = await sql<{ post_id: string; snapshot_date: string | Date; metrics: unknown }>(
    `select post_id, snapshot_date, metrics
     from admin_social_snapshots
     order by snapshot_date asc`,
  );
  const grouped: Record<string, SnapshotPoint[]> = {};
  for (const row of rows) {
    grouped[row.post_id] ??= [];
    grouped[row.post_id].push({ date: dateOnly(row.snapshot_date), metrics: parseMetrics(row.metrics) });
  }
  return grouped;
}

export async function listManualMetrics(): Promise<ManualMetric[]> {
  const rows = await sql<{
    id: string | number;
    platform: "facebook" | "soundcloud";
    label: string;
    url: string | null;
    metric_name: string;
    metric_value: number | string;
    recorded_on: string | Date;
    notes: string | null;
  }>(
    `select id, platform, label, url, metric_name, metric_value, recorded_on, notes
     from admin_manual_metrics
     order by recorded_on desc, id desc`,
  );
  return rows.map((row) => ({
    id: String(row.id),
    platform: row.platform,
    label: row.label,
    url: row.url,
    metricName: row.metric_name,
    metricValue: Number(row.metric_value),
    recordedOn: dateOnly(row.recorded_on),
    notes: row.notes,
  }));
}

export async function insertManualMetric(input: {
  platform: "facebook" | "soundcloud";
  label: string;
  url: string | null;
  metricName: string;
  metricValue: number;
  recordedOn: string;
  notes: string | null;
}): Promise<void> {
  await sql(
    `insert into admin_manual_metrics (platform, label, url, metric_name, metric_value, recorded_on, notes)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [input.platform, input.label, input.url, input.metricName, input.metricValue, input.recordedOn, input.notes],
  );
}

export async function deleteManualMetric(id: string): Promise<boolean> {
  const rows = await sql<{ id: string }>("delete from admin_manual_metrics where id = $1 returning id", [id]);
  return rows.length > 0;
}

export async function getSyncState(): Promise<SyncState> {
  const rows = await sql<{
    last_refresh_at: string | Date | null;
    last_refresh_ok: boolean | null;
    last_error: string | null;
    last_request_count: number;
    refresh_started_at: string | Date | null;
  }>("select last_refresh_at, last_refresh_ok, last_error, last_request_count, refresh_started_at from admin_sync_state where id = 1");
  const row = rows[0];
  return {
    lastRefreshAt: iso(row?.last_refresh_at ?? null),
    lastRefreshOk: row?.last_refresh_ok ?? null,
    lastError: row?.last_error ?? null,
    lastRequestCount: Number(row?.last_request_count ?? 0),
    refreshStartedAt: iso(row?.refresh_started_at ?? null),
  };
}

export async function markRefreshStarted(): Promise<void> {
  await sql("update admin_sync_state set refresh_started_at = now() where id = 1");
}

export async function markRefreshFinished(ok: boolean, error: string | null, requestCount: number): Promise<void> {
  await sql(
    `update admin_sync_state
     set last_refresh_at = now(),
         last_refresh_ok = $1,
         last_error = $2,
         last_request_count = $3,
         refresh_started_at = null
     where id = 1`,
    [ok, error, requestCount],
  );
}

export async function youtubePosts(): Promise<Array<{ id: string; youtubeVideoId: string | null }>> {
  const rows = await sql<{ id: string; youtube_video_id: string | null }>(
    "select id, youtube_video_id from admin_social_posts where platform = 'youtube'",
  );
  return rows.map((row) => ({ id: row.id, youtubeVideoId: row.youtube_video_id }));
}
