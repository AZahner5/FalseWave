# FALSEWAVE

Official site for FALSEWAVE, a heavy rock / post-hardcore project out of Redlands, CA.

The homepage covers the Bright Little Earthquake pre-save, the Silver Tide release schedule and lyrics, the Slip Away catalog, and a release-updates mailing list.

## Local development

```bash
npm install
env -u DATABASE_URL npm run dev
```

The mailing list stores emails in local PGlite when `DATABASE_URL` is unset. Published hosting uses the app Postgres database declared in `cursor-app.json`.

## Build

```bash
npm run build
env -u DATABASE_URL npm start
```
