import type { BufferPost } from "@/lib/admin/buffer";
import { rewriteFalsewaveLinks } from "@/lib/admin/config";
import type { PostMetric } from "@/lib/admin/metrics";

function metrics(values: Record<string, number>): PostMetric[] {
  return Object.entries(values).map(([type, value]) => ({
    type,
    name: type,
    value,
    unit: type === "engagementRate" ? "percentage" : "count",
  }));
}

export const SAMPLE_POSTS: BufferPost[] = [
  {
    id: "sample-yt-white-dark",
    platform: "youtube",
    channelId: "6b2ff9f801be4a856c0ba2fd",
    via: "network",
    body: 'Official lyric video for "White Dark" by FALSEWAVE.',
    url: "https://www.youtube.com/watch?v=IUUuBWZN2oA",
    thumbnailUrl: "https://i.ytimg.com/vi/IUUuBWZN2oA/hqdefault.jpg",
    youtubeVideoId: "IUUuBWZN2oA",
    publishedAt: "2026-12-27T18:13:00.000Z",
    metrics: metrics({ views: 42, reactions: 3, comments: 1, engagementRate: 9.5 }),
    metricsUpdatedAt: "2026-12-27T18:14:04.266Z",
  },
  {
    id: "sample-yt-deleted-white-dark",
    platform: "youtube",
    channelId: "6b2ff9f801be4a856c0ba2fd",
    via: "network",
    body: 'Official lyric video for "White Dark" by FALSEWAVE.',
    url: "https://www.youtube.com/watch?v=HterUOk1swQ",
    thumbnailUrl: "https://i.ytimg.com/vi/HterUOk1swQ/hqdefault.jpg",
    youtubeVideoId: "HterUOk1swQ",
    publishedAt: "2026-12-27T05:28:13.000Z",
    metrics: metrics({ views: 6, reactions: 0, comments: 0, engagementRate: 0 }),
    metricsUpdatedAt: "2026-12-27T16:57:38.881Z",
  },
  {
    id: "sample-yt-monsters",
    platform: "youtube",
    channelId: "6b2ff9f801be4a856c0ba2fd",
    via: "network",
    body: 'Official lyric video for "Monsters" by FALSEWAVE.',
    url: "https://www.youtube.com/watch?v=wd3QZ6xgJo8",
    thumbnailUrl: "https://i.ytimg.com/vi/wd3QZ6xgJo8/hqdefault.jpg",
    youtubeVideoId: "wd3QZ6xgJo8",
    publishedAt: "2026-12-27T05:00:38.000Z",
    metrics: metrics({ views: 18, reactions: 1, comments: 0, engagementRate: 5.5 }),
    metricsUpdatedAt: "2026-12-27T16:55:42.551Z",
  },
  {
    id: "sample-ig-monsters",
    platform: "instagram",
    channelId: "6b2ffa6801be4a856c0ba7c3",
    via: "network",
    body: '"Monsters" by FALSEWAVE — stream it now on Spotify.',
    url: "https://www.instagram.com/falsewavemusic/",
    thumbnailUrl: null,
    youtubeVideoId: null,
    publishedAt: "2026-12-26T18:01:29.000Z",
    metrics: metrics({
      views: 108,
      reactions: 4,
      comments: 0,
      engagementRate: 5.49,
      shares: 1,
      saves: 0,
      reach: 91,
      totalTimeWatched: 6.87,
    }),
    metricsUpdatedAt: "2026-12-27T17:35:22.250Z",
  },
  {
    id: "sample-tt-monsters",
    platform: "tiktok",
    channelId: "6b2ffa8a01be4a856c0ba93a",
    via: "network",
    body: rewriteFalsewaveLinks('"Monsters" by FALSEWAVE — https://www.tiktok.com/@falsewave3'),
    url: rewriteFalsewaveLinks(
      "https://www.tiktok.com/@falsewave3/video/7723498974182690062",
    ),
    thumbnailUrl: null,
    youtubeVideoId: null,
    publishedAt: "2026-12-26T18:00:00.000Z",
    metrics: metrics({
      views: 573,
      reactions: 23,
      comments: 2,
      engagementRate: 4.36,
      shares: 0,
      reach: 0,
      totalTimeWatched: 23.5,
    }),
    metricsUpdatedAt: "2026-12-27T16:36:29.213Z",
  },
];

export const SAMPLE_SNAPSHOTS: Record<string, Array<{ date: string; metrics: PostMetric[] }>> = {
  "sample-yt-white-dark": [
    { date: "2026-12-25", metrics: metrics({ views: 8, reactions: 0, comments: 0, engagementRate: 0 }) },
    { date: "2026-12-26", metrics: metrics({ views: 21, reactions: 1, comments: 0, engagementRate: 4.7 }) },
    { date: "2026-12-27", metrics: metrics({ views: 42, reactions: 3, comments: 1, engagementRate: 9.5 }) },
  ],
  "sample-yt-monsters": [
    { date: "2026-12-25", metrics: metrics({ views: 10, reactions: 0, comments: 0, engagementRate: 0 }) },
    { date: "2026-12-26", metrics: metrics({ views: 14, reactions: 1, comments: 0, engagementRate: 7.1 }) },
    { date: "2026-12-27", metrics: metrics({ views: 18, reactions: 1, comments: 0, engagementRate: 5.5 }) },
  ],
  "sample-ig-monsters": [
    { date: "2026-12-26", metrics: metrics({ views: 74, reactions: 2, comments: 0, engagementRate: 3.1, reach: 61 }) },
    { date: "2026-12-27", metrics: metrics({ views: 108, reactions: 4, comments: 0, engagementRate: 5.49, reach: 91 }) },
  ],
  "sample-tt-monsters": [
    { date: "2026-12-26", metrics: metrics({ views: 410, reactions: 16, comments: 1, engagementRate: 4.1 }) },
    { date: "2026-12-27", metrics: metrics({ views: 573, reactions: 23, comments: 2, engagementRate: 4.36 }) },
  ],
};
