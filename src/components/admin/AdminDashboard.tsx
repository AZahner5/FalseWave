"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Sparkline } from "@/components/admin/Sparkline";
import { DISPLAY_METRICS, formatMetric, metricValue, type PostMetric } from "@/lib/admin/metrics";
import { platformLabel } from "@/lib/admin/config";
import { captionWithoutTitle, formatPlanDate, groupUpcomingByDay } from "@/lib/admin/plan";

type Snapshot = { date: string; metrics: PostMetric[] };

type DashboardPost = {
  id: string;
  platform: string;
  via: string | null;
  body: string;
  url: string | null;
  publishedAt: string | null;
  metrics: PostMetric[];
  adminHidden: boolean;
  networkMissing: boolean;
  snapshots: Snapshot[];
};

type ManualMetric = {
  id: string;
  platform: "facebook" | "soundcloud";
  label: string;
  url: string | null;
  metricName: string;
  metricValue: number;
  recordedOn: string;
  notes: string | null;
};

type FollowerCard = {
  platform: "youtube" | "instagram" | "tiktok" | "facebook" | "soundcloud";
  label: string;
  count: number | null;
  approximate: boolean;
  source: "auto" | "manual" | "seed" | null;
  recordedOn: string | null;
  lastAttemptOk: boolean | null;
  lastError: string | null;
  stale: boolean;
  manual: boolean;
  history: Array<{ date: string; count: number }>;
};

type UpcomingItem = {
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

type PlanRelease = {
  date: string;
  title: string;
  type: string;
  upload?: string;
  pitch?: string;
  notes?: string;
  state: "released" | "next" | "upcoming";
};

type AdminPlanView = {
  asOf: string;
  releases: PlanRelease[];
  albumTracks: string[];
  sections: Array<{ title: string; items: string[] }>;
};

type DashboardData = {
  bufferConfigured: boolean;
  bufferConnected: boolean;
  bufferKeySource: "stored" | "environment" | null;
  sampleData: boolean;
  lastRefreshLabel: string;
  lastError: string | null;
  cooldownMs: number;
  totals: Array<{ platform: string; label: string; totals: Record<string, number> }>;
  posts: DashboardPost[];
  manual: ManualMetric[];
  followers: FollowerCard[];
  followerRefreshLabel: string;
  followerRefreshError: string | null;
  plan: AdminPlanView | null;
  planSource: "dashboard" | "environment" | null;
  planError: string | null;
  upcoming: UpcomingItem[];
  upcomingStale: boolean;
  upcomingError: string | null;
  upcomingRefreshLabel: string;
};

type SortKey = "publishedAt" | "platform" | "views" | "reactions" | "comments";

function firstLine(text: string): string {
  return text.split("\n").find((line) => line.trim())?.trim() || "Untitled post";
}

function formatTotal(type: string, value: number): string {
  return formatMetric({
    type,
    name: type,
    value,
    unit: type === "engagementRate" ? "percentage" : "count",
  });
}

function metricLabel(type: string): string {
  const labels: Record<string, string> = {
    views: "Views",
    reactions: "Likes",
    comments: "Comments",
    engagementRate: "Eng. rate",
    shares: "Shares",
    saves: "Saves",
    reach: "Reach",
    totalTimeWatched: "Watch time",
    averageTimeWatched: "Avg. watch",
    impressions: "Impressions",
  };
  return labels[type] ?? type;
}

function postCountLabel(count: number): string {
  return `${count} ${count === 1 ? "post" : "posts"}`;
}

export function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [platform, setPlatform] = useState("all");
  const [query, setQuery] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("publishedAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [refreshing, setRefreshing] = useState(false);
  const [bufferKey, setBufferKey] = useState("");
  const [bufferPending, setBufferPending] = useState(false);
  const [followerPlatform, setFollowerPlatform] = useState<FollowerCard["platform"]>("instagram");
  const [followerCount, setFollowerCount] = useState("");
  const [followerPending, setFollowerPending] = useState(false);
  const [tab, setTab] = useState<"analytics" | "upcoming" | "plan">("analytics");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [planDraft, setPlanDraft] = useState("");
  const [planPending, setPlanPending] = useState(false);

  async function load() {
    const response = await fetch("/api/admin/dashboard");
    if (response.status === 401) {
      window.location.reload();
      return;
    }
    const payload = (await response.json()) as DashboardData & { error?: string };
    if (!response.ok) {
      setError(payload.error || "Could not load the dashboard.");
      return;
    }
    setData(payload);
    setError("");
  }

  useEffect(() => {
    load().catch(() => setError("Could not load the dashboard."));
  }, []);

  const posts = useMemo(() => {
    if (!data) return [];
    const filtered = data.posts.filter((post) => {
      if (!showHidden && (post.adminHidden || post.networkMissing)) return false;
      if (platform !== "all" && post.platform !== platform) return false;
      if (query && !`${post.body} ${post.platform}`.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
    return filtered.sort((a, b) => {
      const direction = sortDir === "asc" ? 1 : -1;
      if (sortKey === "platform") return a.platform.localeCompare(b.platform) * direction;
      if (sortKey === "publishedAt") {
        return ((Date.parse(a.publishedAt || "") || 0) - (Date.parse(b.publishedAt || "") || 0)) * direction;
      }
      return ((metricValue(a.metrics, sortKey) ?? -1) - (metricValue(b.metrics, sortKey) ?? -1)) * direction;
    });
  }, [data, platform, query, showHidden, sortKey, sortDir]);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.reload();
  }

  async function refresh() {
    setRefreshing(true);
    try {
      const response = await fetch("/api/admin/refresh", { method: "POST" });
      const payload = (await response.json()) as { error?: string; bufferError?: string };
      if (!response.ok) {
        setError(payload.error || "Refresh failed.");
      } else if (payload.bufferError) {
        setError(payload.bufferError);
      }
      await load();
    } finally {
      setRefreshing(false);
    }
  }

  async function toggleHidden(post: DashboardPost) {
    await fetch(`/api/admin/posts/${post.id}/hide`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hidden: !post.adminHidden }),
    });
    await load();
  }

  async function addManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/admin/manual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platform: form.get("platform"),
        label: form.get("label"),
        url: form.get("url"),
        metricName: form.get("metricName"),
        metricValue: Number(form.get("metricValue")),
        recordedOn: form.get("recordedOn"),
        notes: form.get("notes"),
      }),
    });
    const payload = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(payload.error || "Could not save that entry.");
      return;
    }
    event.currentTarget.reset();
    await load();
  }

  async function removeManual(id: string) {
    await fetch(`/api/admin/manual/${id}`, { method: "DELETE" });
    await load();
  }

  async function saveBufferKey(event: FormEvent) {
    event.preventDefault();
    setBufferPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/buffer", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: bufferKey }),
      });
      const payload = (await response.json()) as { error?: string; refreshError?: string | null };
      if (!response.ok) {
        setBufferKey("");
        setError(payload.error || "Could not save that Buffer key.");
        return;
      }
      setBufferKey("");
      if (payload.refreshError) setError(payload.refreshError);
      await load();
    } finally {
      setBufferPending(false);
    }
  }

  async function removeBufferKey() {
    setBufferPending(true);
    try {
      await fetch("/api/admin/buffer", { method: "DELETE" });
      await load();
    } finally {
      setBufferPending(false);
    }
  }

  if (!data) {
    return (
      <section className="admin-card">
        <p>{error || "Loading dashboard…"}</p>
      </section>
    );
  }

  return (
    <div className="admin-dashboard">
      <header className="admin-top">
        <div>
          <p className="admin-kicker">Private</p>
          <h1>Dashboard</h1>
          <p className="admin-muted">Last refresh: {data.lastRefreshLabel}</p>
        </div>
        <div className="admin-actions">
          <button className="btn btn-ghost" type="button" onClick={refresh} disabled={refreshing}>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <button className="btn btn-ghost" type="button" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      {error ? <p className="admin-error">{error}</p> : null}
      {!error && data.lastError ? <p className="admin-error">{data.lastError}</p> : null}
      {data.sampleData ? <p className="admin-note">Showing local sample data. This never loads in production.</p> : null}
      {data.followerRefreshError ? <p className="admin-error">{data.followerRefreshError}</p> : null}

      <nav className="admin-tabs" aria-label="Admin sections">
        {(
          [
            ["analytics", "Analytics"],
            ["upcoming", "Upcoming"],
            ["plan", "Plan"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? "btn btn-small" : "btn btn-ghost btn-small"}
            type="button"
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "upcoming" ? (
        <section className="admin-card">
          <h2>Upcoming posts</h2>
          <p className="admin-muted">Times are Pacific. Last Buffer check: {data.upcomingRefreshLabel}</p>
          {data.upcomingStale ? (
            <p className="admin-error">
              Upcoming posts may be stale{data.upcomingError ? `: ${data.upcomingError}` : ""}. Showing the last good list.
            </p>
          ) : null}
          {data.upcoming.length === 0 ? (
            <p className="admin-muted">No upcoming posts to show.</p>
          ) : (
            <div className="admin-upcoming-days">
              {groupUpcomingByDay(data.upcoming).map((day) => (
                <section key={day.day} className="admin-upcoming-day">
                  <h3>{formatPlanDate(day.day)}</h3>
                  <ul className="admin-upcoming">
                    {day.groups.map((group) => {
                      const open = Boolean(expanded[group.id]);
                      const captions = group.posts.map((post) => post.caption);
                      const sharedCaption = captions.every((caption) => caption === captions[0]) ? captions[0] : "";
                      const previewSource = captionWithoutTitle(sharedCaption || group.posts[0]?.caption || "", group.title);
                      const preview =
                        previewSource.length > 110 && !open ? `${previewSource.slice(0, 110)}…` : previewSource;
                      return (
                        <li key={group.id} className={group.hasReminder ? "is-reminder" : ""}>
                          {group.thumbnailUrl ? <img src={group.thumbnailUrl} alt="" /> : null}
                          <div className={group.thumbnailUrl ? "" : "admin-upcoming-copy"}>
                            <h3>{group.title}</h3>
                            {preview ? <p className="admin-caption">{open && sharedCaption ? captionWithoutTitle(sharedCaption, group.title) : preview}</p> : null}
                            <ul className="admin-upcoming-slots">
                              {group.posts.map((post) => (
                                <li key={post.id} className={post.publishMode === "reminder" ? "is-reminder" : ""}>
                                  <span>{post.platformLabel}</span>
                                  <span>
                                    {new Intl.DateTimeFormat("en-US", {
                                      timeZone: "America/Los_Angeles",
                                      hour: "numeric",
                                      minute: "2-digit",
                                      timeZoneName: "short",
                                    }).format(new Date(post.dueAt))}
                                  </span>
                                  <span className={post.publishMode === "reminder" ? "admin-reminder" : ""}>
                                    {post.publishMode === "automatic"
                                      ? "Automatic"
                                      : post.publishMode === "reminder"
                                        ? "Reminder — finish by hand"
                                        : post.status || "Outside Buffer"}
                                  </span>
                                  {post.note ? <span className="admin-reminder-note">{post.note}</span> : null}
                                  {post.url ? (
                                    <a href={post.url} target="_blank" rel="noreferrer">
                                      Open
                                    </a>
                                  ) : null}
                                </li>
                              ))}
                            </ul>
                            {open && !sharedCaption
                              ? group.posts.map((post) => (
                                  <p key={`${post.id}-caption`} className="admin-caption">
                                    <strong>{post.platformLabel}</strong>
                                    {"\n"}
                                    {post.caption || "No caption"}
                                  </p>
                                ))
                              : null}
                            {previewSource || !sharedCaption ? (
                              <button
                                className="btn btn-ghost btn-small"
                                type="button"
                                onClick={() => setExpanded((current) => ({ ...current, [group.id]: !open }))}
                              >
                                {open ? "Show less" : "Show full caption"}
                              </button>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === "plan" ? (
        <section className="admin-plan">
          {!data.plan ? (
            <section className="admin-card admin-empty">
              <h2>No plan loaded</h2>
              <p>{data.planError || "Set ADMIN_PLAN_JSON, or paste a plan below."}</p>
            </section>
          ) : (
            <>
              <section className="admin-card">
                <p className="admin-kicker">As of {formatPlanDate(data.plan.asOf)}</p>
                <h2>Release timeline</h2>
                <ol className="admin-timeline">
                  {data.plan.releases.map((release) => (
                    <li key={`${release.date}-${release.title}`} className={`is-${release.state}`}>
                      <p className="admin-kicker">
                        {formatPlanDate(release.date)} · {release.type} · {release.state === "released" ? "Released" : release.state === "next" ? "Next" : "Upcoming"}
                      </p>
                      <h3>{release.title}</h3>
                      {release.upload ? <p>{release.upload}</p> : null}
                      {release.pitch ? <p className="admin-muted">{release.pitch}</p> : null}
                      {release.notes ? <p className="admin-muted">{release.notes}</p> : null}
                    </li>
                  ))}
                </ol>
              </section>
              <section className="admin-card">
                <h2>Album track order</h2>
                <ol className="admin-tracks">
                  {data.plan.albumTracks.map((track) => (
                    <li key={track}>{track}</li>
                  ))}
                </ol>
              </section>
              {data.plan.sections.map((section) => (
                <section key={section.title} className="admin-card">
                  <h2>{section.title}</h2>
                  <ul className="admin-plan-items">
                    {section.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </>
          )}
          <details className="admin-card admin-plan-replace">
            <summary>Replace plan</summary>
            <p className="admin-muted">Paste the plan JSON. A saved copy takes precedence over ADMIN_PLAN_JSON.</p>
            <form
              className="admin-buffer-form"
              onSubmit={async (event) => {
                event.preventDefault();
                setPlanPending(true);
                setError("");
                try {
                  const response = await fetch("/api/admin/plan", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ raw: planDraft }),
                  });
                  const payload = (await response.json()) as { error?: string };
                  if (!response.ok) {
                    setError(payload.error || "Could not save that plan.");
                    return;
                  }
                  setPlanDraft("");
                  await load();
                } finally {
                  setPlanPending(false);
                }
              }}
            >
              <label>
                Plan JSON
                <textarea value={planDraft} onChange={(event) => setPlanDraft(event.target.value)} rows={8} required />
              </label>
              <button className="btn" type="submit" disabled={planPending}>
                {planPending ? "Saving…" : "Save plan"}
              </button>
            </form>
          </details>
        </section>
      ) : null}

      {tab === "analytics" ? (
      <>
      <section className="admin-followers">
        {data.followers.map((item) => (
          <article key={item.platform} className="admin-card">
            <p className="admin-kicker">{item.label}</p>
            <p className="admin-total-posts">
              {item.count == null ? "—" : `${item.approximate ? "~" : ""}${item.count}`}
            </p>
            <p className="admin-muted">
              {item.recordedOn ? `Updated ${item.recordedOn}` : "No count yet"}
              {item.manual ? " · manually recorded" : item.source === "auto" ? " · automatic" : ""}
              {item.approximate ? " · approximate" : ""}
            </p>
            {item.stale ? (
              <p className="admin-error">Last update failed{item.lastError ? `: ${item.lastError}` : ""}. Showing the last good value.</p>
            ) : null}
            <Sparkline values={item.history.map((point) => point.count)} />
          </article>
        ))}
      </section>

      <section className="admin-card">
        <h2>Update follower count</h2>
        <p className="admin-muted">
          Instagram and Facebook are entered by hand. YouTube, TikTok, and SoundCloud can also be corrected here if a public fetch fails.
        </p>
        <form
          className="admin-buffer-form"
          onSubmit={async (event) => {
            event.preventDefault();
            setFollowerPending(true);
            setError("");
            try {
              const response = await fetch("/api/admin/followers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ platform: followerPlatform, count: Number(followerCount) }),
              });
              const payload = (await response.json()) as { error?: string };
              if (!response.ok) {
                setError(payload.error || "Could not save that follower count.");
                return;
              }
              setFollowerCount("");
              await load();
            } finally {
              setFollowerPending(false);
            }
          }}
        >
          <label>
            Platform
            <select
              value={followerPlatform}
              onChange={(event) => setFollowerPlatform(event.target.value as FollowerCard["platform"])}
            >
              <option value="youtube">YouTube</option>
              <option value="instagram">Instagram</option>
              <option value="tiktok">TikTok</option>
              <option value="facebook">Facebook</option>
              <option value="soundcloud">SoundCloud</option>
            </select>
          </label>
          <label>
            Follower count
            <input
              type="number"
              min="0"
              step="1"
              value={followerCount}
              onChange={(event) => setFollowerCount(event.target.value)}
              required
            />
          </label>
          <button className="btn" type="submit" disabled={followerPending}>
            {followerPending ? "Saving…" : "Save count"}
          </button>
        </form>
      </section>

      <section className="admin-card">
        <h2>Buffer connection</h2>
        <p className="admin-muted">
          Paste a Buffer API key with read access to posts, channels, and insights. Create one in{" "}
          <a href="https://publish.buffer.com/settings/api" target="_blank" rel="noreferrer">
            Buffer API settings
          </a>
          . The key is stored encrypted and is never shown again.
        </p>
        <p className="admin-muted">
          {data.bufferConnected
            ? data.bufferKeySource === "environment"
              ? "Using the BUFFER_API_KEY environment variable."
              : "A Buffer API key is saved."
            : "No Buffer API key is connected yet."}
        </p>
        <form className="admin-buffer-form" onSubmit={saveBufferKey}>
          <label>
            Buffer API key
            <input
              type="password"
              autoComplete="off"
              value={bufferKey}
              onChange={(event) => setBufferKey(event.target.value)}
              placeholder={data.bufferConnected ? "Paste a replacement key" : "Paste Buffer API key"}
              required
            />
          </label>
          <button className="btn" type="submit" disabled={bufferPending}>
            {bufferPending ? "Checking…" : data.bufferConnected ? "Replace key" : "Connect Buffer"}
          </button>
          {data.bufferKeySource === "stored" ? (
            <button className="btn btn-ghost" type="button" onClick={removeBufferKey} disabled={bufferPending}>
              Remove key
            </button>
          ) : null}
        </form>
      </section>

      {!data.bufferConfigured ? (
        <section className="admin-card admin-empty">
          <h2>No social posts yet</h2>
          <p>Connect Buffer above to load YouTube, Instagram, and TikTok posts. Facebook and SoundCloud can still be entered by hand below.</p>
        </section>
      ) : null}

      <section className="admin-totals">
        {data.totals.map((item) => (
          <article key={item.platform} className="admin-card">
            <p className="admin-kicker">{item.label}</p>
            <p className="admin-total-posts">{postCountLabel(item.totals.posts ?? 0)}</p>
            <dl>
              {DISPLAY_METRICS.filter((type) => item.totals[type] !== undefined).map((type) => (
                <div key={type}>
                  <dt>{metricLabel(type)}</dt>
                  <dd>{formatTotal(type, item.totals[type])}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </section>

      <section className="admin-card">
        <div className="admin-filters">
          <label>
            Platform
            <select value={platform} onChange={(event) => setPlatform(event.target.value)}>
              <option value="all">All</option>
              <option value="youtube">YouTube</option>
              <option value="instagram">Instagram</option>
              <option value="tiktok">TikTok</option>
            </select>
          </label>
          <label>
            Search
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter posts" />
          </label>
          <label>
            Sort
            <select value={sortKey} onChange={(event) => setSortKey(event.target.value as SortKey)}>
              <option value="publishedAt">Date</option>
              <option value="platform">Platform</option>
              <option value="views">Views</option>
              <option value="reactions">Likes</option>
              <option value="comments">Comments</option>
            </select>
          </label>
          <label>
            Order
            <select value={sortDir} onChange={(event) => setSortDir(event.target.value as "asc" | "desc")}>
              <option value="desc">High to low</option>
              <option value="asc">Low to high</option>
            </select>
          </label>
          <label className="admin-check">
            <input type="checkbox" checked={showHidden} onChange={(event) => setShowHidden(event.target.checked)} />
            Show hidden
          </label>
        </div>

        {posts.length === 0 ? (
          <p className="admin-muted">{data.posts.length === 0 ? "No posts loaded yet." : "No posts match these filters."}</p>
        ) : (
          <ul className="admin-posts">
            {posts.map((post) => {
              const trendType = metricValue(post.metrics, "views") !== null ? "views" : "reactions";
              const trend = post.snapshots.map((snapshot) => metricValue(snapshot.metrics, trendType) ?? 0);
              return (
                <li key={post.id} className={post.adminHidden || post.networkMissing ? "is-hidden" : ""}>
                  <div className="admin-post-main">
                    <p className="admin-kicker">
                      {platformLabel(post.platform)}
                      {post.via === "network" ? " · native" : ""}
                      {post.networkMissing ? " · missing on network" : ""}
                      {post.adminHidden ? " · hidden" : ""}
                    </p>
                    <h2>{firstLine(post.body)}</h2>
                    <p className="admin-muted">
                      {post.publishedAt
                        ? new Intl.DateTimeFormat("en-US", {
                            timeZone: "America/Los_Angeles",
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          }).format(new Date(post.publishedAt))
                        : "Unknown date"}
                    </p>
                    <div className="admin-metrics">
                      {post.metrics.map((metric) => (
                        <span key={metric.type}>
                          {metricLabel(metric.type)}: {formatMetric(metric)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="admin-post-side">
                    <Sparkline values={trend} />
                    {post.url ? (
                      <a href={post.url} target="_blank" rel="noreferrer">
                        Open post
                      </a>
                    ) : null}
                    <button className="btn btn-ghost btn-small" type="button" onClick={() => toggleHidden(post)}>
                      {post.adminHidden ? "Unhide" : "Hide"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="admin-card">
        <h2>Facebook and SoundCloud</h2>
        <p className="admin-muted">These networks are not in Buffer. Record a post or account metric with a date.</p>
        <form className="admin-manual-form" onSubmit={addManual}>
          <label>
            Platform
            <select name="platform" defaultValue="facebook">
              <option value="facebook">Facebook</option>
              <option value="soundcloud">SoundCloud</option>
            </select>
          </label>
          <label>
            Label
            <input name="label" required placeholder="Post or account name" />
          </label>
          <label>
            Metric
            <input name="metricName" required placeholder="views, plays, followers…" />
          </label>
          <label>
            Value
            <input name="metricValue" type="number" step="any" required />
          </label>
          <label>
            Date
            <input name="recordedOn" type="date" required />
          </label>
          <label>
            Link
            <input name="url" type="url" placeholder="https://" />
          </label>
          <label className="admin-span">
            Notes
            <input name="notes" placeholder="Optional" />
          </label>
          <button className="btn" type="submit">
            Save metric
          </button>
        </form>
        {data.manual.length === 0 ? (
          <p className="admin-muted">No manual metrics yet.</p>
        ) : (
          <ul className="admin-manual-list">
            {data.manual.map((entry) => (
              <li key={entry.id}>
                <div>
                  <p className="admin-kicker">
                    {platformLabel(entry.platform)} · {entry.recordedOn}
                  </p>
                  <strong>{entry.label}</strong>
                  <p>
                    {entry.metricName}: {entry.metricValue}
                  </p>
                  {entry.url ? (
                    <a href={entry.url} target="_blank" rel="noreferrer">
                      Open
                    </a>
                  ) : null}
                </div>
                <button className="btn btn-ghost btn-small" type="button" onClick={() => removeManual(entry.id)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      </>
      ) : null}
    </div>
  );
}
