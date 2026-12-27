export const FOLLOWER_PLATFORMS = ["youtube", "instagram", "tiktok", "facebook", "soundcloud"] as const;
export type FollowerPlatform = (typeof FOLLOWER_PLATFORMS)[number];

export const AUTO_FOLLOWER_PLATFORMS = ["youtube", "tiktok", "soundcloud"] as const;

export const FOLLOWER_URLS: Record<FollowerPlatform, string> = {
  youtube: "https://www.youtube.com/channel/UCqWF0bdblq7yQfsAcunzulw",
  instagram: "https://www.instagram.com/falsewavemusic/",
  tiktok: "https://www.tiktok.com/@falsewavemusic",
  facebook: "https://www.facebook.com/profile.php?id=61563225787760",
  soundcloud: "https://soundcloud.com/falsewave",
};

export const YOUTUBE_CHANNEL_ID = "UCqWF0bdblq7yQfsAcunzulw";

const PAGE_HEADERS = {
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "en-US,en;q=0.9",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

export type ParsedCount = {
  count: number;
  approximate: boolean;
};

export type FollowerFetchResult =
  | { ok: true; count: number; approximate: boolean; source: "auto" }
  | { ok: false; error: string };

export function parseAbbreviatedCount(raw: string): ParsedCount | null {
  const text = raw.trim().replace(/,/g, "");
  const match = text.match(/^(\d+(?:\.\d+)?)([KMB])?$/i);
  if (!match) return null;
  const base = Number(match[1]);
  if (!Number.isFinite(base)) return null;
  const suffix = match[2]?.toUpperCase();
  const multiplier = suffix === "K" ? 1_000 : suffix === "M" ? 1_000_000 : suffix === "B" ? 1_000_000_000 : 1;
  return {
    count: Math.round(base * multiplier),
    approximate: Boolean(suffix) || match[1].includes("."),
  };
}

export function parseYoutubeSubscribers(html: string): ParsedCount | null {
  const labeled = html.match(/([\d.,]+[KMB]?)\s+subscribers?/i);
  if (labeled?.[1]) return parseAbbreviatedCount(labeled[1]);
  const json = html.match(/"subscriberCount"\s*:\s*"?(?:(\d+)|([\d.,]+[KMB]?))"?/i);
  if (json?.[1]) return { count: Number(json[1]), approximate: false };
  if (json?.[2]) return parseAbbreviatedCount(json[2]);
  return null;
}

export function parseTiktokFollowers(html: string): ParsedCount | null {
  const stats = html.match(/"stats"\s*:\s*\{[^}]*"followerCount"\s*:\s*"?(\d+)"?/);
  if (stats?.[1]) return { count: Number(stats[1]), approximate: false };
  const plain = html.match(/"followerCount"\s*:\s*"?(\d+)"?/);
  if (plain?.[1]) return { count: Number(plain[1]), approximate: false };
  return null;
}

export function parseSoundcloudFollowers(html: string): ParsedCount | null {
  const hydrated = html.match(/"permalink"\s*:\s*"falsewave"[\s\S]{0,400}?"followers_count"\s*:\s*(\d+)/);
  if (hydrated?.[1]) return { count: Number(hydrated[1]), approximate: false };
  const reverse = html.match(/"followers_count"\s*:\s*(\d+)[\s\S]{0,400}?"permalink"\s*:\s*"falsewave"/);
  if (reverse?.[1]) return { count: Number(reverse[1]), approximate: false };
  return null;
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: PAGE_HEADERS,
    redirect: "follow",
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}).`);
  }
  return response.text();
}

async function fetchYoutubeFromApi(): Promise<ParsedCount | null> {
  const key = process.env.YOUTUBE_API_KEY?.trim() ?? "";
  if (!key) return null;
  const url = new URL("https://www.googleapis.com/youtube/v3/channels");
  url.searchParams.set("part", "statistics");
  url.searchParams.set("id", YOUTUBE_CHANNEL_ID);
  url.searchParams.set("key", key);
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`YouTube API failed (${response.status}).`);
  const payload = (await response.json()) as {
    items?: Array<{ statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean } }>;
  };
  const stats = payload.items?.[0]?.statistics;
  if (!stats || stats.hiddenSubscriberCount || stats.subscriberCount == null) {
    throw new Error("YouTube API did not return a subscriber count.");
  }
  const count = Number(stats.subscriberCount);
  if (!Number.isInteger(count) || count < 0) throw new Error("YouTube API returned an invalid subscriber count.");
  return { count, approximate: false };
}

export async function fetchYoutubeFollowers(): Promise<FollowerFetchResult> {
  try {
    const fromApi = await fetchYoutubeFromApi();
    if (fromApi) return { ok: true, ...fromApi, source: "auto" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "YouTube API failed.";
    try {
      const parsed = parseYoutubeSubscribers(await fetchText(FOLLOWER_URLS.youtube));
      if (!parsed) return { ok: false, error: `${message} Public page did not include a subscriber count.` };
      return { ok: true, ...parsed, source: "auto" };
    } catch (pageError) {
      const pageMessage = pageError instanceof Error ? pageError.message : "Public page fetch failed.";
      return { ok: false, error: `${message} ${pageMessage}` };
    }
  }

  try {
    const parsed = parseYoutubeSubscribers(await fetchText(FOLLOWER_URLS.youtube));
    if (!parsed) return { ok: false, error: "YouTube page did not include a subscriber count." };
    return { ok: true, ...parsed, source: "auto" };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "YouTube fetch failed." };
  }
}

export async function fetchTiktokFollowers(): Promise<FollowerFetchResult> {
  try {
    const parsed = parseTiktokFollowers(await fetchText(FOLLOWER_URLS.tiktok));
    if (!parsed) return { ok: false, error: "TikTok page did not include followerCount." };
    return { ok: true, ...parsed, source: "auto" };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "TikTok fetch failed." };
  }
}

export async function fetchSoundcloudFollowers(): Promise<FollowerFetchResult> {
  try {
    const parsed = parseSoundcloudFollowers(await fetchText(FOLLOWER_URLS.soundcloud));
    if (!parsed) return { ok: false, error: "SoundCloud page did not include followers_count." };
    return { ok: true, ...parsed, source: "auto" };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "SoundCloud fetch failed." };
  }
}

export function followerLabel(platform: FollowerPlatform): string {
  if (platform === "youtube") return "YouTube subscribers";
  if (platform === "instagram") return "Instagram followers";
  if (platform === "tiktok") return "TikTok followers";
  if (platform === "facebook") return "Facebook followers";
  return "SoundCloud followers";
}
