create table if not exists admin_login_attempts (
  id bigserial primary key,
  ip text not null,
  attempted_at timestamptz not null default now(),
  succeeded boolean not null default false
);

create index if not exists admin_login_attempts_ip_time
  on admin_login_attempts (ip, attempted_at desc);

create table if not exists admin_social_posts (
  id text primary key,
  channel_id text not null,
  platform text not null,
  via text,
  body text not null default '',
  url text,
  thumbnail_url text,
  youtube_video_id text,
  published_at timestamptz,
  metrics jsonb not null default '[]'::jsonb,
  metrics_updated_at timestamptz,
  admin_hidden boolean not null default false,
  network_missing boolean not null default false,
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists admin_social_snapshots (
  post_id text not null references admin_social_posts(id) on delete cascade,
  snapshot_date date not null,
  metrics jsonb not null default '[]'::jsonb,
  captured_at timestamptz not null default now(),
  primary key (post_id, snapshot_date)
);

create table if not exists admin_manual_metrics (
  id bigserial primary key,
  platform text not null check (platform in ('facebook', 'soundcloud')),
  label text not null,
  url text,
  metric_name text not null,
  metric_value double precision not null,
  recorded_on date not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists admin_sync_state (
  id integer primary key default 1 check (id = 1),
  last_refresh_at timestamptz,
  last_refresh_ok boolean,
  last_error text,
  last_request_count integer not null default 0,
  refresh_started_at timestamptz
);

insert into admin_sync_state (id) values (1)
on conflict (id) do nothing;
