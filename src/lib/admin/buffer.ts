import {
  BUFFER_CHANNEL_IDS,
  BUFFER_ORGANIZATION_ID,
  rewriteFalsewaveLinks,
  type SocialPlatform,
} from "@/lib/admin/config";
import { resolveBufferApiKey } from "@/lib/admin/buffer-key";
import type { PostMetric } from "@/lib/admin/metrics";
import type { UpcomingBufferPost } from "@/lib/admin/plan";
import { extractYoutubeId } from "@/lib/admin/youtube";

const BUFFER_ENDPOINT = "https://api.buffer.com";

const POSTS_QUERY = `
query AdminPublishedPosts($after: String) {
  posts(
    first: 100
    after: $after
    input: {
      organizationId: "${BUFFER_ORGANIZATION_ID}"
      filter: {
        status: [sent]
        channelIds: [${BUFFER_CHANNEL_IDS.map((id) => `"${id}"`).join(", ")}]
      }
      sort: [{ field: dueAt, direction: desc }]
    }
  ) {
    edges {
      node {
        id
        text
        via
        sentAt
        dueAt
        channelId
        channelService
        externalLink
        assets {
          source
          thumbnail
        }
        metrics {
          type
          name
          value
          unit
        }
        metricsUpdatedAt
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
  }
}
`;

const VALIDATE_QUERY = `
query ValidateBufferKey {
  channels(input: { organizationId: "${BUFFER_ORGANIZATION_ID}" }) {
    id
    service
  }
  posts(
    first: 1
    input: {
      organizationId: "${BUFFER_ORGANIZATION_ID}"
      filter: {
        status: [sent]
        channelIds: [${BUFFER_CHANNEL_IDS.map((id) => `"${id}"`).join(", ")}]
      }
    }
  ) {
    edges {
      node {
        id
        metrics {
          type
          value
        }
      }
    }
  }
}
`;

export type BufferPost = {
  id: string;
  platform: SocialPlatform;
  channelId: string;
  via: string | null;
  body: string;
  url: string | null;
  thumbnailUrl: string | null;
  youtubeVideoId: string | null;
  publishedAt: string | null;
  metrics: PostMetric[];
  metricsUpdatedAt: string | null;
};

type GraphqlAsset = {
  source?: string | null;
  thumbnail?: string | null;
};

type GraphqlPost = {
  id: string;
  text?: string | null;
  via?: string | null;
  sentAt?: string | null;
  dueAt?: string | null;
  channelId: string;
  channelService: string;
  externalLink?: string | null;
  assets?: GraphqlAsset[] | null;
  metrics?: PostMetric[] | null;
  metricsUpdatedAt?: string | null;
};

export class BufferApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BufferApiError";
  }
}

function asPlatform(value: string): SocialPlatform | null {
  if (value === "youtube" || value === "instagram" || value === "tiktok") return value;
  return null;
}

function postUrl(platform: SocialPlatform, externalLink: string | null, assetSource: string | null): string | null {
  const raw = externalLink || (platform === "instagram" ? null : assetSource);
  if (!raw) {
    if (platform === "tiktok") return "https://www.tiktok.com/@falsewavemusic";
    if (platform === "instagram") return "https://www.instagram.com/falsewavemusic/";
    if (platform === "youtube") return "https://www.youtube.com/@FalseWave";
    return null;
  }
  return rewriteFalsewaveLinks(raw);
}

async function bufferRequest(
  query: string,
  variables: Record<string, unknown>,
  apiKey?: string,
): Promise<{ data: unknown; requests: number }> {
  const key = (apiKey ?? (await resolveBufferApiKey())).trim();
  if (!key) throw new BufferApiError("No Buffer API key is configured.");

  const response = await fetch(BUFFER_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (response.status === 429) {
    throw new BufferApiError("Buffer rate limit reached. Try again later.");
  }
  if (response.status === 401 || response.status === 403) {
    throw new BufferApiError("Buffer rejected that API key.");
  }
  if (!response.ok) {
    throw new BufferApiError(`Buffer request failed (${response.status}).`);
  }

  const payload = (await response.json()) as { data?: unknown; errors?: Array<{ message?: string }> };
  if (payload.errors?.length) {
    throw new BufferApiError(payload.errors[0]?.message || "Buffer returned an error.");
  }
  return { data: payload.data, requests: 1 };
}

export async function validateBufferApiKey(apiKey: string): Promise<void> {
  const trimmed = apiKey.trim();
  if (trimmed.length < 8 || trimmed.length > 512) {
    throw new BufferApiError("Enter a Buffer API key.");
  }
  const result = await bufferRequest(VALIDATE_QUERY, {}, trimmed);
  const data = result.data as { channels?: unknown; posts?: unknown } | undefined;
  if (!data || !Array.isArray(data.channels) || !data.posts) {
    throw new BufferApiError("Buffer did not accept that API key for posts, channels, and insights.");
  }
}

const SCHEDULED_QUERY = `
query AdminScheduledPosts($after: String) {
  posts(
    first: 100
    after: $after
    input: {
      organizationId: "${BUFFER_ORGANIZATION_ID}"
      filter: {
        status: [scheduled]
        channelIds: [${BUFFER_CHANNEL_IDS.map((id) => `"${id}"`).join(", ")}]
      }
      sort: [{ field: dueAt, direction: asc }]
    }
  ) {
    edges {
      node {
        id
        text
        dueAt
        channelId
        channelService
        schedulingType
        assets {
          id
          thumbnail
        }
        metadata {
          ... on InstagramPostMetadata { type }
          ... on YoutubePostMetadata { type }
          ... on TiktokPostMetadata { type }
        }
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
  }
}
`;

type ScheduledNode = {
  id: string;
  text?: string | null;
  dueAt?: string | null;
  channelId: string;
  channelService: string;
  schedulingType?: string | null;
  assets?: Array<{ id?: string | null; thumbnail?: string | null }> | null;
  metadata?: { type?: string | null } | null;
};

export async function fetchScheduledPosts(): Promise<{ posts: UpcomingBufferPost[]; requests: number }> {
  const posts: UpcomingBufferPost[] = [];
  let after: string | null = null;
  let requests = 0;

  for (let page = 0; page < 10; page += 1) {
    const result = await bufferRequest(SCHEDULED_QUERY, { after });
    requests += result.requests;
    const connection = (result.data as { posts?: { edges?: Array<{ node: ScheduledNode }>; pageInfo?: { endCursor?: string; hasNextPage?: boolean } } })
      ?.posts;
    for (const edge of connection?.edges ?? []) {
      const node = edge.node;
      const platform = asPlatform(node.channelService);
      if (!platform) continue;
      const assets = node.assets ?? [];
      posts.push({
        id: node.id,
        platform,
        channelId: node.channelId,
        caption: rewriteFalsewaveLinks(node.text ?? ""),
        dueAt: node.dueAt ?? null,
        schedulingType: node.schedulingType ?? null,
        postType: node.metadata?.type ?? null,
        thumbnailUrl: assets.find((asset) => asset.thumbnail)?.thumbnail ?? null,
        assetIds: assets.map((asset) => asset.id).filter((id): id is string => Boolean(id)),
      });
    }
    if (!connection?.pageInfo?.hasNextPage || !connection.pageInfo.endCursor) break;
    after = connection.pageInfo.endCursor;
  }

  return { posts, requests };
}

export async function fetchPublishedPosts(): Promise<{ posts: BufferPost[]; requests: number }> {
  const posts: BufferPost[] = [];
  let after: string | null = null;
  let requests = 0;

  for (let page = 0; page < 20; page += 1) {
    const result = await bufferRequest(POSTS_QUERY, { after });
    requests += result.requests;
    const connection = (result.data as { posts?: { edges?: Array<{ node: GraphqlPost }>; pageInfo?: { endCursor?: string; hasNextPage?: boolean } } })
      ?.posts;
    for (const edge of connection?.edges ?? []) {
      const node = edge.node;
      const platform = asPlatform(node.channelService);
      if (!platform) continue;
      const asset = node.assets?.[0];
      const url = postUrl(platform, node.externalLink ?? null, asset?.source ?? null);
      posts.push({
        id: node.id,
        platform,
        channelId: node.channelId,
        via: node.via ?? null,
        body: rewriteFalsewaveLinks(node.text ?? ""),
        url,
        thumbnailUrl: asset?.thumbnail ?? null,
        youtubeVideoId: platform === "youtube" ? extractYoutubeId(url, asset?.source, node.externalLink) : null,
        publishedAt: node.sentAt ?? node.dueAt ?? null,
        metrics: node.metrics ?? [],
        metricsUpdatedAt: node.metricsUpdatedAt ?? null,
      });
    }
    if (!connection?.pageInfo?.hasNextPage || !connection.pageInfo.endCursor) break;
    after = connection.pageInfo.endCursor;
  }

  return { posts, requests };
}
