create table if not exists admin_credentials (
  id integer primary key default 1 check (id = 1),
  password_hash text,
  session_version integer not null default 1,
  password_set_at timestamptz,
  setup_consumed_at timestamptz
);

insert into admin_credentials (id) values (1)
on conflict (id) do nothing;

create table if not exists admin_setup_attempts (
  id bigserial primary key,
  ip text not null,
  attempted_at timestamptz not null default now(),
  succeeded boolean not null default false
);

create index if not exists admin_setup_attempts_ip_time
  on admin_setup_attempts (ip, attempted_at desc);
