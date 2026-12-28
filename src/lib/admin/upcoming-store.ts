import { sql } from "@/lib/db";
import type { UpcomingBufferPost } from "@/lib/admin/plan";

export type UpcomingSyncState = {
  lastRefreshAt: string | null;
  lastRefreshOk: boolean | null;
  lastError: string | null;
};

function iso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return value;
}

export async function replaceUpcomingPosts(posts: UpcomingBufferPost[]): Promise<void> {
  await sql("delete from admin_upcoming_posts");
  for (const post of posts) {
    await sql(
      `insert into admin_upcoming_posts (
         id, platform, channel_id, caption, due_at, scheduling_type, post_type, thumbnail_url, asset_ids, last_seen_at
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb, now())`,
      [
        post.id,
        post.platform,
        post.channelId,
        post.caption,
        post.dueAt,
        post.schedulingType,
        post.postType,
        post.thumbnailUrl,
        JSON.stringify(post.assetIds),
      ],
    );
  }
}

export async function listUpcomingPosts(): Promise<UpcomingBufferPost[]> {
  const rows = await sql<{
    id: string;
    platform: string;
    channel_id: string;
    caption: string;
    due_at: string | Date | null;
    scheduling_type: string | null;
    post_type: string | null;
    thumbnail_url: string | null;
    asset_ids: unknown;
  }>(
    `select id, platform, channel_id, caption, due_at, scheduling_type, post_type, thumbnail_url, asset_ids
     from admin_upcoming_posts
     order by due_at asc nulls last`,
  );
  return rows.map((row) => ({
    id: row.id,
    platform: row.platform,
    channelId: row.channel_id,
    caption: row.caption,
    dueAt: iso(row.due_at),
    schedulingType: row.scheduling_type,
    postType: row.post_type,
    thumbnailUrl: row.thumbnail_url,
    assetIds: Array.isArray(row.asset_ids) ? row.asset_ids.filter((id): id is string => typeof id === "string") : [],
  }));
}

export async function getUpcomingSyncState(): Promise<UpcomingSyncState> {
  const rows = await sql<{
    last_refresh_at: string | Date | null;
    last_refresh_ok: boolean | null;
    last_error: string | null;
  }>("select last_refresh_at, last_refresh_ok, last_error from admin_upcoming_sync where id = 1");
  const row = rows[0];
  return {
    lastRefreshAt: iso(row?.last_refresh_at ?? null),
    lastRefreshOk: row?.last_refresh_ok ?? null,
    lastError: row?.last_error ?? null,
  };
}

export async function markUpcomingSync(ok: boolean, error: string | null): Promise<void> {
  await sql(
    `update admin_upcoming_sync
     set last_refresh_at = now(), last_refresh_ok = $1, last_error = $2
     where id = 1`,
    [ok, error],
  );
}
