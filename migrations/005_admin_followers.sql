create table if not exists admin_follower_counts (
  platform text primary key check (platform in ('youtube', 'instagram', 'tiktok', 'facebook', 'soundcloud')),
  count integer,
  approximate boolean not null default false,
  source text check (source in ('auto', 'manual', 'seed')),
  recorded_on date,
  recorded_at timestamptz,
  last_attempt_at timestamptz,
  last_attempt_ok boolean,
  last_error text
);

create table if not exists admin_follower_snapshots (
  platform text not null check (platform in ('youtube', 'instagram', 'tiktok', 'facebook', 'soundcloud')),
  snapshot_date date not null,
  count integer not null,
  approximate boolean not null default false,
  source text not null check (source in ('auto', 'manual', 'seed')),
  captured_at timestamptz not null default now(),
  primary key (platform, snapshot_date)
);

create table if not exists admin_follower_sync (
  id integer primary key default 1 check (id = 1),
  last_refresh_at timestamptz,
  last_refresh_ok boolean,
  last_error text
);

insert into admin_follower_sync (id) values (1)
on conflict (id) do nothing;

insert into admin_follower_counts (platform, count, approximate, source, recorded_on, recorded_at, last_attempt_at, last_attempt_ok)
values
  ('instagram', 8, false, 'seed', '2026-12-27', '2026-12-27T00:00:00Z', '2026-12-27T00:00:00Z', true),
  ('facebook', 0, false, 'seed', '2026-12-27', '2026-12-27T00:00:00Z', '2026-12-27T00:00:00Z', true)
on conflict (platform) do nothing;

insert into admin_follower_snapshots (platform, snapshot_date, count, approximate, source)
values
  ('instagram', '2026-12-27', 8, false, 'seed'),
  ('facebook', '2026-12-27', 0, false, 'seed')
on conflict (platform, snapshot_date) do nothing;
