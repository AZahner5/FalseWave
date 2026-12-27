create table if not exists admin_buffer_connection (
  id integer primary key default 1 check (id = 1),
  encrypted_key text,
  updated_at timestamptz
);

insert into admin_buffer_connection (id) values (1)
on conflict (id) do nothing;
