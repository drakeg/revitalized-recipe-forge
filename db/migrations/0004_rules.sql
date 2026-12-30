-- Who may do what. Runs on new installs and on a database converted from Supabase, where the old
-- policies let anyone edit subscriptions and let people mark themselves as paid.

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public'
      and tablename in ('recipes', 'recipe_categories', 'recipe_category_assignments', 'meal_plans', 'meal_plan_items', 'shopping_lists',
        'shopping_list_items', 'subscribers', 'recipe_ratings', 'user_preferences', 'recipe_collections', 'recipe_collection_items',
        'recipe_swap_requests', 'private_messages', 'recipe_gifts', 'recipe_contributors')
      or (schemaname = 'public' and tablename = 'profiles' and policyname not in ('read own profile', 'update own profile')) loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

alter table public.recipes enable row level security;
alter table public.recipe_categories enable row level security;
alter table public.recipe_category_assignments enable row level security;
alter table public.meal_plans enable row level security;
alter table public.meal_plan_items enable row level security;
alter table public.shopping_lists enable row level security;
alter table public.shopping_list_items enable row level security;
alter table public.subscribers enable row level security;
alter table public.recipe_ratings enable row level security;
alter table public.user_preferences enable row level security;
alter table public.recipe_collections enable row level security;
alter table public.recipe_collection_items enable row level security;
alter table public.recipe_swap_requests enable row level security;
alter table public.private_messages enable row level security;
alter table public.recipe_gifts enable row level security;
alter table public.recipe_contributors enable row level security;

revoke all on public.recipes, public.recipe_categories, public.recipe_category_assignments, public.meal_plans, public.meal_plan_items,
  public.shopping_lists, public.shopping_list_items, public.subscribers, public.recipe_ratings, public.user_preferences,
  public.recipe_collections, public.recipe_collection_items, public.recipe_swap_requests, public.private_messages,
  public.recipe_gifts, public.recipe_contributors, public.profiles from app_anon, app_user;

-- Your own things
create policy "own recipes" on public.recipes for all to app_user
  using (user_id = (select app_auth.uid()) and public.is_active()) with check (user_id = (select app_auth.uid()) and public.is_active());
create policy "own meal plans" on public.meal_plans for all to app_user
  using (user_id = (select app_auth.uid()) and public.is_active()) with check (user_id = (select app_auth.uid()) and public.is_active());
create policy "own preferences" on public.user_preferences for all to app_user
  using (user_id = (select app_auth.uid()) and public.is_active()) with check (user_id = (select app_auth.uid()) and public.is_active());
create policy "own collections" on public.recipe_collections for all to app_user
  using (user_id = (select app_auth.uid()) and public.is_active()) with check (user_id = (select app_auth.uid()) and public.is_active());
create policy "own shopping lists" on public.shopping_lists for all to app_user
  using (user_id = (select app_auth.uid()) and public.is_active())
  with check (user_id = (select app_auth.uid()) and public.is_active()
    and (meal_plan_id is null or exists (select 1 from public.meal_plans m where m.id = meal_plan_id)));
grant select, insert, update, delete on public.recipes, public.meal_plans, public.user_preferences, public.recipe_collections,
  public.shopping_lists to app_user;

-- What's inside them. The subqueries run under the policies above, so "exists" means "exists and is yours".
create policy "categories of own recipes" on public.recipe_category_assignments for all to app_user
  using (exists (select 1 from public.recipes r where r.id = recipe_id)) with check (exists (select 1 from public.recipes r where r.id = recipe_id));
create policy "meals in own plans" on public.meal_plan_items for all to app_user
  using (exists (select 1 from public.meal_plans m where m.id = meal_plan_id))
  with check (exists (select 1 from public.meal_plans m where m.id = meal_plan_id) and exists (select 1 from public.recipes r where r.id = recipe_id));
create policy "items in own lists" on public.shopping_list_items for all to app_user
  using (exists (select 1 from public.shopping_lists s where s.id = shopping_list_id))
  with check (exists (select 1 from public.shopping_lists s where s.id = shopping_list_id)
    and (recipe_id is null or exists (select 1 from public.recipes r where r.id = recipe_id)));
create policy "recipes in own collections" on public.recipe_collection_items for all to app_user
  using (exists (select 1 from public.recipe_collections c where c.id = collection_id))
  with check (added_by = (select app_auth.uid()) and exists (select 1 from public.recipe_collections c where c.id = collection_id)
    and exists (select 1 from public.recipes r where r.id = recipe_id));
create policy "ratings of own recipes" on public.recipe_ratings for all to app_user
  using (user_id = (select app_auth.uid()) and exists (select 1 from public.recipes r where r.id = recipe_id))
  with check (user_id = (select app_auth.uid()) and exists (select 1 from public.recipes r where r.id = recipe_id));
grant select, insert, update, delete on public.recipe_category_assignments, public.meal_plan_items, public.shopping_list_items,
  public.recipe_collection_items, public.recipe_ratings to app_user;

create policy "everyone reads categories" on public.recipe_categories for select to app_user using (true);
grant select on public.recipe_categories to app_user;

-- Profile details, but never is_paid, is_admin or email
grant select on public.profiles to app_user;
grant update (name, username, avatar_url, first_name, last_name, bio, phone) on public.profiles to app_user;

-- Between two people. Reading and sending go through the functions below, which add names.
create policy "read own messages" on public.private_messages for select to app_user
  using ((select app_auth.uid()) in (sender_id, recipient_id) and public.is_active());
create policy "mark received messages" on public.private_messages for update to app_user
  using (recipient_id = (select app_auth.uid()) and public.is_active()) with check (recipient_id = (select app_auth.uid()));
create policy "read own gifts" on public.recipe_gifts for select to app_user
  using ((select app_auth.uid()) in (giver_id, recipient_id) and public.is_active());
create policy "open received gifts" on public.recipe_gifts for update to app_user
  using (recipient_id = (select app_auth.uid()) and public.is_active()) with check (recipient_id = (select app_auth.uid()));
create policy "read own swaps" on public.recipe_swap_requests for select to app_user
  using ((select app_auth.uid()) in (requester_id, target_user_id) and public.is_active());
create policy "answer own swaps" on public.recipe_swap_requests for update to app_user
  using ((select app_auth.uid()) in (requester_id, target_user_id) and public.is_active()) with check ((select app_auth.uid()) in (requester_id, target_user_id));
grant select on public.private_messages, public.recipe_gifts, public.recipe_swap_requests to app_user;
grant update (is_read) on public.private_messages to app_user;
grant update (is_opened) on public.recipe_gifts to app_user;
grant update (status, updated_at) on public.recipe_swap_requests to app_user;

-- Subscriptions belong to an account, not an email address. Only the server reads or writes them.
alter table public.subscribers drop constraint if exists subscribers_email_key;
create unique index if not exists subscribers_user_key on public.subscribers (user_id);

-- ---------- functions ----------
-- How someone appears to a person they've exchanged something with. A username that looks like an
-- email address is replaced by the real one, so nobody can pose as someone else.
create function public.person(p uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('username', case when coalesce(username, '') = '' or username like '%@%' then email else username end, 'first_name', first_name, 'last_name', last_name) from public.profiles where id = p
$$;

create function public.my_messages() returns table (id uuid, sender_id uuid, recipient_id uuid, message text, recipe_id uuid, is_read boolean,
  created_at timestamptz, sender_profile json, recipient_profile json, recipe json)
language sql stable security definer set search_path = '' as $$
  select m.id, m.sender_id, m.recipient_id, m.message, m.recipe_id, m.is_read, m.created_at, public.person(m.sender_id), public.person(m.recipient_id),
    (select json_build_object('title', r.title) from public.recipes r where r.id = m.recipe_id)
  from public.private_messages m where app_auth.uid() in (m.sender_id, m.recipient_id) and public.is_active() order by m.created_at desc limit 500
$$;

create function public.my_gifts() returns table (id uuid, giver_id uuid, recipient_id uuid, recipe_id uuid, gift_message text, is_opened boolean,
  created_at timestamptz, giver_profile json, recipient_profile json, recipe json)
language sql stable security definer set search_path = '' as $$
  select g.id, g.giver_id, g.recipient_id, g.recipe_id, g.gift_message, g.is_opened, g.created_at, public.person(g.giver_id), public.person(g.recipient_id),
    (select json_build_object('title', r.title) from public.recipes r where r.id = g.recipe_id)
  from public.recipe_gifts g where app_auth.uid() in (g.giver_id, g.recipient_id) and public.is_active() order by g.created_at desc limit 500
$$;

create function public.my_swaps() returns table (id uuid, requester_id uuid, target_user_id uuid, offered_recipe_id uuid, requested_recipe_id uuid,
  message text, status text, created_at timestamptz, requester_profile json, target_profile json, offered_recipe json, requested_recipe json)
language sql stable security definer set search_path = '' as $$
  select s.id, s.requester_id, s.target_user_id, s.offered_recipe_id, s.requested_recipe_id, s.message, s.status, s.created_at,
    public.person(s.requester_id), public.person(s.target_user_id),
    (select json_build_object('title', r.title) from public.recipes r where r.id = s.offered_recipe_id),
    (select json_build_object('title', r.title) from public.recipes r where r.id = s.requested_recipe_id)
  from public.recipe_swap_requests s where app_auth.uid() in (s.requester_id, s.target_user_id) and public.is_active() order by s.created_at desc limit 500
$$;

-- Message someone by their exact email or username. False means nobody has it. 30 tries an hour,
-- hits or misses, so it can't be used to check lists of addresses.
create table public.message_attempts (user_id uuid not null references public.profiles (id) on delete cascade, created_at timestamptz not null default now());
create index message_attempts_user on public.message_attempts (user_id, created_at);
alter table public.message_attempts enable row level security;
revoke all on public.message_attempts from app_anon, app_user;

create function public.send_message(p_to text, p_message text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := app_auth.uid(); target uuid; body text := btrim(coalesce(p_message, '')); wanted text := lower(btrim(coalesce(p_to, '')));
begin
  if me is null or not public.is_active() then raise exception 'not allowed' using errcode = '42501'; end if;
  if body = '' or char_length(body) > 4000 then raise exception 'Write a message of up to 4,000 characters.'; end if;
  perform pg_advisory_xact_lock(hashtext('send_message' || me::text));
  delete from public.message_attempts where created_at < now() - interval '1 hour';
  if (select count(*) from public.message_attempts a where a.user_id = me) >= 30 then
    raise exception 'That''s a lot of messages. Try again in an hour.';
  end if;
  insert into public.message_attempts (user_id) values (me);
  select p.id into target from public.profiles p where p.disabled_at is null and p.id <> me and wanted in (lower(p.email), lower(p.username))
    order by lower(p.email) = wanted desc limit 1;
  if target is null then return false; end if;
  insert into public.private_messages (sender_id, recipient_id, message) values (me, target, body);
  return true;
end $$;

-- Average and count for one of your own recipes.
create or replace function public.get_recipe_rating_stats(recipe_id_param uuid) returns table (average_rating numeric, total_ratings integer)
language sql stable security definer set search_path = '' as $$
  select round(avg(t.rating), 2), count(*)::int from public.recipe_ratings t
  where t.recipe_id = recipe_id_param and exists (select 1 from public.recipes r where r.id = recipe_id_param and r.user_id = app_auth.uid())
$$;

revoke all on function public.person(uuid), public.my_messages(), public.my_gifts(), public.my_swaps(), public.send_message(text, text),
  public.get_recipe_rating_stats(uuid) from public, app_anon, app_user;
grant execute on function public.my_messages(), public.my_gifts(), public.my_swaps(), public.send_message(text, text),
  public.get_recipe_rating_stats(uuid) to app_user;
