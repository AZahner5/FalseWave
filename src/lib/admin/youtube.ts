import { KNOWN_DELETED_YOUTUBE_IDS } from "@/lib/admin/config";

const YOUTUBE_ID_RE =
  /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

export function extractYoutubeId(...values: Array<string | null | undefined>): string | null {
  for (const value of values) {
    if (!value) continue;
    const match = value.match(YOUTUBE_ID_RE);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function isKnownDeletedYoutubeId(id: string | null): boolean {
  return Boolean(id && (KNOWN_DELETED_YOUTUBE_IDS as readonly string[]).includes(id));
}

export async function youtubeVideoExists(id: string): Promise<boolean | null> {
  if (isKnownDeletedYoutubeId(id)) return false;
  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`;
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: { Accept: "application/json" },
    });
    if (response.ok) return true;
    if (response.status === 401 || response.status === 403 || response.status === 404) return false;
    return null;
  } catch {
    return null;
  }
}
