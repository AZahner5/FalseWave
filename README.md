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

- `ADMIN_PASSWORD_HASH` — scrypt hash from `node scripts/hash-admin-password.mjs '<password>'`, format `scrypt$16384$8$1$<salt>$<hash>`. `ADMIN_PASSWORD` is accepted as a fallback and compared securely.
- `ADMIN_SESSION_SECRET` — random string, at least 16 characters, used to sign the HTTP-only session cookie.
- `BUFFER_API_KEY` — Buffer personal API key with insights read access. If it is unset, the dashboard stays available after login and shows an empty Buffer state.

Optional local-only flag:

- `ADMIN_SAMPLE_DATA=1` — loads sample posts only when `DATABASE_URL` is unset. Production hosting with Postgres ignores this flag.

## Build

```bash
npm run build
env -u DATABASE_URL npm start
```
