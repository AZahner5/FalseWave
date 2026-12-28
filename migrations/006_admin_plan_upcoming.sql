create table if not exists admin_plan_override (
  id integer primary key default 1 check (id = 1),
  plan_json jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists admin_upcoming_posts (
  id text primary key,
  platform text not null,
  channel_id text not null,
  caption text not null default '',
  due_at timestamptz,
  scheduling_type text,
  post_type text,
  thumbnail_url text,
  asset_ids jsonb not null default '[]'::jsonb,
  last_seen_at timestamptz not null default now()
);

create table if not exists admin_upcoming_sync (
  id integer primary key default 1 check (id = 1),
  last_refresh_at timestamptz,
  last_refresh_ok boolean,
  last_error text
);

insert into admin_upcoming_sync (id) values (1)
on conflict (id) do nothing;
