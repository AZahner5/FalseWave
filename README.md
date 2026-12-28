# FALSEWAVE

Official site for FALSEWAVE, a heavy rock / post-hardcore project out of Redlands, CA.

The homepage covers the Bright Little Earthquake pre-save, the Silver Tide release schedule and lyrics, the Slip Away catalog, and a release-updates mailing list.

## Local development

```bash
npm install
env -u DATABASE_URL npm run dev
```

The mailing list stores emails in local PGlite when `DATABASE_URL` is unset. Published hosting uses the app Postgres database declared in `cursor-app.json`.

## Admin dashboard

`/admin` is a private social analytics dashboard. It is not linked from the public site.

Required environment variables:

- `ADMIN_SESSION_SECRET` — random string, at least 16 characters. Signs the HTTP-only session cookie and encrypts a saved Buffer API key.

Password options, at least one of:

- One-time setup: set `ADMIN_SETUP_TOKEN_HASH` to the SHA-256 hex digest of a one-time token, then open `/admin/setup#token=<token>`. The token stays in the URL fragment so it is not sent in request logs. After the password is saved, the token cannot be reused.
- `ADMIN_PASSWORD_HASH` — scrypt hash from `node scripts/hash-admin-password.mjs '<password>'`, format `scrypt$16384$8$1$<salt>$<hash>`.
- `ADMIN_PASSWORD` — plaintext fallback, compared securely.

If a password is stored from setup, that hash is used for login. Changing the password invalidates existing sessions.

`/admin` stays locked when no password exists.

Buffer:

- After login, paste a Buffer API key in the dashboard. The key needs read access to posts, channels, and insights. Create one at [Buffer API settings](https://publish.buffer.com/settings/api).
- The saved key is encrypted at rest with AES-256-GCM. The encryption key is derived from `ADMIN_SESSION_SECRET`. The raw key is never returned to the browser.
- `BUFFER_API_KEY` — optional fallback if no key is saved in the dashboard.

If no Buffer key is available, the background Buffer refresh does nothing and does not record a failed refresh.

Follower counts:

- YouTube subscribers, TikTok followers, and SoundCloud followers are read from the public pages on the same daily cadence and when Refresh is used.
- Instagram and Facebook counts are entered by hand. The dashboard is seeded with the December 27, 2026 manual values: Instagram 8, Facebook 0.
- Any of the five counts can be updated manually from `/admin`.
- `YOUTUBE_API_KEY` is optional. If it is set, YouTube subscribers are read from the YouTube Data API first, then the public channel page.

Plan and upcoming posts:

- `ADMIN_PLAN_JSON` — the release and promotion plan as plain JSON, or the same JSON encoded as base64. Expected object shape: `asOf`, optional `timezone`, `releases` (`date`, `title`, `type`, optional `upload`, `pitch`, `notes`), `albumTracks`, `sections` (`title`, `items`), optional `extraUpcoming` (`at`, `platform`, `title`, optional `status`, `url`, `bufferAssetId`), and optional `postNotes` keyed by Buffer post id.
- A plan saved from the dashboard is stored in Postgres and takes precedence over `ADMIN_PLAN_JSON`.
- Upcoming Buffer posts are read during the existing daily Buffer refresh and the Refresh button. They are not fetched on every page view.

Optional local-only flag:

- `ADMIN_SAMPLE_DATA=1` — loads sample posts only when `DATABASE_URL` is unset. Production hosting with Postgres ignores this flag.

## Build

```bash
npm run build
env -u DATABASE_URL npm start
```
