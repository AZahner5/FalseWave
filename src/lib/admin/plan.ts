export type PlanRelease = {
  date: string;
  title: string;
  type: string;
  upload?: string;
  pitch?: string;
  notes?: string;
};

export type PlanSection = {
  title: string;
  items: string[];
};

export type ExtraUpcoming = {
  at: string;
  platform: string;
  title: string;
  status?: string;
  url?: string;
  bufferAssetId?: string;
};

export type AdminPlan = {
  asOf: string;
  timezone?: string;
  releases: PlanRelease[];
  albumTracks: string[];
  sections: PlanSection[];
  extraUpcoming: ExtraUpcoming[];
  postNotes: Record<string, string>;
};

export type UpcomingBufferPost = {
  id: string;
  platform: string;
  channelId: string;
  caption: string;
  dueAt: string | null;
  schedulingType: string | null;
  postType: string | null;
  thumbnailUrl: string | null;
  assetIds: string[];
};

export type UpcomingItem = {
  id: string;
  source: "buffer" | "plan";
  platform: string;
  platformLabel: string;
  dueAt: string;
  title: string;
  caption: string;
  note: string | null;
  thumbnailUrl: string | null;
  publishMode: "automatic" | "reminder" | "external";
  status: string | null;
  url: string | null;
  isStory: boolean;
  assetIds: string[];
};

export type UpcomingGroup = {
  id: string;
  day: string;
  title: string;
  thumbnailUrl: string | null;
  posts: UpcomingItem[];
  hasReminder: boolean;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

export function parsePlanJson(raw: string): AdminPlan {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Plan JSON is empty.");
  let text = trimmed;
  if (!trimmed.startsWith("{")) {
    try {
      text = typeof Buffer !== "undefined" ? Buffer.from(trimmed, "base64").toString("utf8") : atob(trimmed);
    } catch {
      throw new Error("Plan value is neither JSON nor base64 JSON.");
    }
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Plan JSON could not be parsed.");
  }
  return normalizePlan(parsed);
}

export function normalizePlan(value: unknown): AdminPlan {
  const root = asRecord(value);
  if (!root) throw new Error("Plan must be a JSON object.");
  if (typeof root.asOf !== "string" || !root.asOf.trim()) throw new Error("Plan needs an asOf date.");
  if (!Array.isArray(root.releases)) throw new Error("Plan needs a releases list.");
  if (!Array.isArray(root.albumTracks)) throw new Error("Plan needs an albumTracks list.");
  if (!Array.isArray(root.sections)) throw new Error("Plan needs a sections list.");

  const releases = root.releases.map((item, index) => {
    const release = asRecord(item);
    if (!release || typeof release.date !== "string" || typeof release.title !== "string" || typeof release.type !== "string") {
      throw new Error(`Release ${index + 1} needs date, title, and type.`);
    }
    return {
      date: release.date,
      title: release.title,
      type: release.type,
      upload: typeof release.upload === "string" ? release.upload : undefined,
      pitch: typeof release.pitch === "string" ? release.pitch : undefined,
      notes: typeof release.notes === "string" ? release.notes : undefined,
    };
  });

  const sections = root.sections.map((item, index) => {
    const section = asRecord(item);
    if (!section || typeof section.title !== "string" || !Array.isArray(section.items)) {
      throw new Error(`Section ${index + 1} needs a title and items.`);
    }
    return {
      title: section.title,
      items: section.items.filter((entry): entry is string => typeof entry === "string"),
    };
  });

  const extraUpcoming = Array.isArray(root.extraUpcoming)
    ? root.extraUpcoming.flatMap((item) => {
        const extra = asRecord(item);
        if (!extra || typeof extra.at !== "string" || typeof extra.platform !== "string" || typeof extra.title !== "string") {
          return [];
        }
        return [
          {
            at: extra.at,
            platform: extra.platform,
            title: extra.title,
            status: typeof extra.status === "string" ? extra.status : undefined,
            url: typeof extra.url === "string" ? extra.url : undefined,
            bufferAssetId: typeof extra.bufferAssetId === "string" ? extra.bufferAssetId : undefined,
          },
        ];
      })
    : [];

  const postNotes: Record<string, string> = {};
  const notes = asRecord(root.postNotes);
  if (notes) {
    for (const [key, note] of Object.entries(notes)) {
      if (typeof note === "string") postNotes[key] = note;
    }
  }

  return {
    asOf: root.asOf,
    timezone: typeof root.timezone === "string" ? root.timezone : undefined,
    releases,
    albumTracks: root.albumTracks.filter((track): track is string => typeof track === "string"),
    sections,
    extraUpcoming,
    postNotes,
  };
}

export function platformDisplayName(platform: string, postType: string | null): string {
  if (platform === "instagram" && postType === "story") return "Instagram Stories";
  if (platform === "instagram") return "Instagram · @falsewavemusic";
  if (platform === "tiktok") return "TikTok · @falsewavemusic";
  if (platform === "youtube") return "YouTube · FalseWave";
  return platform;
}

export function mergeUpcomingItems(
  bufferPosts: UpcomingBufferPost[],
  plan: AdminPlan | null,
  now = Date.now(),
): UpcomingItem[] {
  const notes = plan?.postNotes ?? {};
  const assetIds = new Set(bufferPosts.flatMap((post) => post.assetIds));
  const items: UpcomingItem[] = [];

  for (const post of bufferPosts) {
    if (!post.dueAt || Date.parse(post.dueAt) <= now) continue;
    const note = notes[post.id] ?? null;
    const caption = post.caption.replaceAll("falsewave3", "falsewavemusic");
    const isStory = post.platform === "instagram" && post.postType === "story";
    const title = caption.trim() ? caption.split("\n").find((line) => line.trim())?.trim() || "Scheduled post" : note || (isStory ? "Instagram Story" : "Scheduled post");
    items.push({
      id: post.id,
      source: "buffer",
      platform: post.platform,
      platformLabel: platformDisplayName(post.platform, post.postType),
      dueAt: post.dueAt,
      title,
      caption,
      note,
      thumbnailUrl: post.thumbnailUrl,
      publishMode: post.schedulingType === "notification" ? "reminder" : "automatic",
      status: null,
      url: null,
      isStory,
      assetIds: post.assetIds,
    });
  }

  for (const extra of plan?.extraUpcoming ?? []) {
    if (Date.parse(extra.at) <= now) continue;
    if (extra.bufferAssetId && assetIds.has(extra.bufferAssetId)) continue;
    const isStory = extra.platform === "instagram" && /story/i.test(extra.title);
    items.push({
      id: `plan:${extra.at}:${extra.title}`,
      source: "plan",
      platform: extra.platform,
      platformLabel: platformDisplayName(extra.platform, isStory ? "story" : null),
      dueAt: extra.at,
      title: extra.title,
      caption: extra.title,
      note: null,
      thumbnailUrl: null,
      publishMode: "external",
      status: extra.status ?? null,
      url: extra.url ?? null,
      isStory,
      assetIds: extra.bufferAssetId ? [extra.bufferAssetId] : [],
    });
  }

  return items.sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
}

export function pacificDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function formatPlanDate(ymd: string): string {
  const match = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return ymd;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function captionWithoutTitle(caption: string, title: string): string {
  const lines = caption.split("\n");
  const first = lines.findIndex((line) => line.trim());
  if (first >= 0 && lines[first].trim() === title.trim()) {
    return lines.slice(first + 1).join("\n").trim();
  }
  return caption.trim() === title.trim() ? "" : caption.trim();
}

export function groupUpcomingByDay(items: UpcomingItem[]): Array<{ day: string; groups: UpcomingGroup[] }> {
  const days = new Map<string, UpcomingItem[]>();
  for (const item of items) {
    const day = pacificDay(item.dueAt);
    days.set(day, [...(days.get(day) ?? []), item]);
  }

  return [...days.entries()].map(([day, dayItems]) => {
    const parent = dayItems.map((_, index) => index);
    const find = (index: number): number => (parent[index] === index ? index : (parent[index] = find(parent[index])));
    const union = (a: number, b: number) => {
      const left = find(a);
      const right = find(b);
      if (left !== right) parent[right] = left;
    };

    for (let i = 0; i < dayItems.length; i += 1) {
      for (let j = i + 1; j < dayItems.length; j += 1) {
        const shared = dayItems[i].assetIds.some((id) => dayItems[j].assetIds.includes(id));
        if (shared) union(i, j);
      }
    }

    const grouped = new Map<number, UpcomingItem[]>();
    dayItems.forEach((item, index) => {
      const root = find(index);
      grouped.set(root, [...(grouped.get(root) ?? []), item]);
    });

    const groups = [...grouped.values()].map((posts) => {
      const ordered = [...posts].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
      return {
        id: ordered.map((post) => post.id).join(":"),
        day,
        title: ordered[0]?.title ?? "Scheduled post",
        thumbnailUrl: ordered.find((post) => post.thumbnailUrl)?.thumbnailUrl ?? null,
        posts: ordered,
        hasReminder: ordered.some((post) => post.publishMode === "reminder" || Boolean(post.note)),
      };
    });

    return { day, groups };
  });
}

export function releaseState(date: string, today: string): "released" | "next" | "upcoming" {
  if (date < today) return "released";
  return "upcoming";
}

export function markNextRelease<T extends { date: string }>(releases: T[], today: string): Array<T & { state: "released" | "next" | "upcoming" }> {
  let nextMarked = false;
  return releases.map((release) => {
    if (release.date < today) return { ...release, state: "released" as const };
    if (!nextMarked) {
      nextMarked = true;
      return { ...release, state: "next" as const };
    }
    return { ...release, state: "upcoming" as const };
  });
}
