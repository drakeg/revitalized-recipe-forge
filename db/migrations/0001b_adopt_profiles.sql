-- A database converted from Supabase already has public.profiles, in this app's old shape. Give it
-- the columns the starter's admin tables expect. On a new install there is nothing to do.
do $$ begin
  if to_regclass('public.profiles') is null then return; end if;
  alter table public.profiles
    add column if not exists email text,
    add column if not exists name text not null default '' check (char_length(name) <= 120),
    add column if not exists is_admin boolean not null default false,
    add column if not exists is_owner boolean not null default false,
    add column if not exists disabled_at timestamptz;
  update public.profiles p set email = lower(u.email),
    name = left(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), 120)
    from app_auth.users u where u.id = p.id and p.email is null;
  alter table public.profiles alter column email set not null, add constraint owner_is_admin check (is_admin or not is_owner);
end $$;
