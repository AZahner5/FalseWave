export const BUFFER_ORGANIZATION_ID = "6b2ff0663d72ade2d68b9d80";

export const BUFFER_CHANNELS = {
  youtube: "6b2ff9f801be4a856c0ba2fd",
  instagram: "6b2ffa6801be4a856c0ba7c3",
  tiktok: "6b2ffa8a01be4a856c0ba93a",
} as const;

export const BUFFER_CHANNEL_IDS = Object.values(BUFFER_CHANNELS);

export const KNOWN_DELETED_YOUTUBE_IDS = ["K8LAwzDL9Qc", "4WEjYI_ThZg", "HterUOk1swQ"] as const;

export const SESSION_COOKIE = "fw_admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_MAX_FAILURES = 5;
export const REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;
export const MANUAL_REFRESH_COOLDOWN_MS = 30 * 60 * 1000;
export const PACIFIC_TZ = "America/Los_Angeles";

export type SocialPlatform = "youtube" | "instagram" | "tiktok";

export function envAdminPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD_HASH?.trim() || process.env.ADMIN_PASSWORD?.trim());
}

export function adminPasswordConfigured(): boolean {
  return envAdminPasswordConfigured();
}

export function adminSessionConfigured(): boolean {
  return (process.env.ADMIN_SESSION_SECRET?.trim() ?? "").length >= 16;
}

export function adminAuthConfigured(): boolean {
  return adminPasswordConfigured() && adminSessionConfigured();
}

export function setupTokenHash(): string {
  return process.env.ADMIN_SETUP_TOKEN_HASH?.trim().toLowerCase() ?? "";
}

export function setupTokenConfigured(): boolean {
  return /^[a-f0-9]{64}$/.test(setupTokenHash());
}

export function bufferApiKey(): string {
  return process.env.BUFFER_API_KEY?.trim() ?? "";
}

export function sampleDataEnabled(): boolean {
  return !process.env.DATABASE_URL?.trim() && process.env.ADMIN_SAMPLE_DATA?.trim() === "1";
}

export function rewriteFalsewaveLinks(value: string): string {
  return value.replaceAll("falsewave3", "falsewavemusic");
}

export function platformLabel(platform: string): string {
  if (platform === "tiktok") return "TikTok · @falsewavemusic";
  if (platform === "instagram") return "Instagram · @falsewavemusic";
  if (platform === "youtube") return "YouTube · FalseWave";
  if (platform === "facebook") return "Facebook";
  if (platform === "soundcloud") return "SoundCloud";
  return platform;
}

export function pacificDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PACIFIC_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatPacific(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Never";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: PACIFIC_TZ,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}
