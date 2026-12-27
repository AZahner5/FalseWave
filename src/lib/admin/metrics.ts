export type PostMetric = {
  type: string;
  name: string;
  value: number;
  unit: string;
};

export const DISPLAY_METRICS = [
  "views",
  "reactions",
  "comments",
  "engagementRate",
  "shares",
  "saves",
  "reach",
  "totalTimeWatched",
  "averageTimeWatched",
  "impressions",
] as const;

export function parseMetrics(value: unknown): PostMetric[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const metric = item as Record<string, unknown>;
    if (typeof metric.type !== "string") return [];
    return [
      {
        type: metric.type,
        name: typeof metric.name === "string" ? metric.name : metric.type,
        value: typeof metric.value === "number" ? metric.value : Number(metric.value) || 0,
        unit: typeof metric.unit === "string" ? metric.unit : "count",
      },
    ];
  });
}

export function metricValue(metrics: PostMetric[], type: string): number | null {
  const match = metrics.find((metric) => metric.type === type);
  return match ? match.value : null;
}

export function formatMetric(metric: PostMetric): string {
  if (metric.unit === "percentage") return `${metric.value.toFixed(metric.value % 1 === 0 ? 0 : 2)}%`;
  if (metric.type === "totalTimeWatched") return `${trimNumber(metric.value)} min`;
  if (metric.type === "averageTimeWatched") return `${trimNumber(metric.value)} sec`;
  return trimNumber(metric.value);
}

function trimNumber(value: number): string {
  if (Math.abs(value) >= 1000) {
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value);
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, "");
}

export function trendSeries(snapshots: { date: string; metrics: PostMetric[] }[], type: string): number[] {
  return snapshots.map((snapshot) => metricValue(snapshot.metrics, type) ?? 0);
}
