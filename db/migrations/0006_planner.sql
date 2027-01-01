-- Saving a week from the free planner. Its meals become ordinary recipes, so the meal plan pages work as usual.
-- planner_key keeps a second save from adding the same recipe again.
alter table public.recipes add column planner_key text check (char_length(planner_key) <= 20);
create unique index recipes_planner_key on public.recipes (user_id, planner_key) where planner_key is not null;

-- Runs as the caller, under the existing policies. Everything is saved, or nothing.
create function public.save_planner_week(payload jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare me uuid := app_auth.uid(); first_day date := (payload->>'start_date')::date; plan_id uuid; list_id uuid; added int;
begin
  if me is null or not public.is_active() then raise exception 'Sign in to save this plan' using errcode = '42501'; end if;
  if first_day is null or first_day not between current_date - 7 and current_date + 60 then raise exception 'Invalid start date'; end if;
  if jsonb_typeof(payload->'recipes') is distinct from 'array' or jsonb_typeof(payload->'meals') is distinct from 'array'
    or jsonb_typeof(payload->'groceries') is distinct from 'array' then raise exception 'Invalid plan'; end if;
  if jsonb_array_length(payload->'recipes') not between 1 and 28 or jsonb_array_length(payload->'meals') not between 1 and 28
    or jsonb_array_length(payload->'groceries') not between 1 and 200 then raise exception 'Invalid plan size'; end if;
  if exists (select 1 from jsonb_to_recordset(payload->'recipes') as r(key text, title text, body text)
      where coalesce(btrim(r.key), '') = '' or coalesce(btrim(r.title), '') = '' or coalesce(btrim(r.body), '') = ''
        or char_length(r.title) > 200 or char_length(r.body) > 5000)
    or exists (select 1 from jsonb_to_recordset(payload->'meals') as m(key text, day int, meal_type text)
      where m.day is null or m.day not between 0 and 6 or m.meal_type is null)
    or exists (select 1 from jsonb_to_recordset(payload->'groceries') as g(ingredient text, checked boolean)
      where coalesce(btrim(g.ingredient), '') = '' or char_length(g.ingredient) > 200) then raise exception 'Invalid plan'; end if;

  -- A recipe saved earlier is reused as it is, including any edits.
  insert into public.recipes (user_id, title, original_text, analysis, planner_key)
    select distinct on (r.key) me, btrim(r.title), r.body, r.body, r.key
    from jsonb_to_recordset(payload->'recipes') as r(key text, title text, body text)
    on conflict (user_id, planner_key) where planner_key is not null do nothing;

  insert into public.meal_plans (user_id, title, description, start_date, end_date)
    values (me, 'Week of ' || to_char(first_day, 'FMMon FMDD'), 'Flexible meal ideas, not a nutrition prescription.', first_day, first_day + 6)
    returning id into plan_id;
  insert into public.meal_plan_items (meal_plan_id, recipe_id, meal_date, meal_type)
    select plan_id, r.id, first_day + m.day, m.meal_type
    from jsonb_to_recordset(payload->'meals') as m(key text, day int, meal_type text)
    join public.recipes r on r.user_id = me and r.planner_key = m.key;
  get diagnostics added = row_count;
  if added <> jsonb_array_length(payload->'meals') then raise exception 'A meal has no recipe'; end if;

  insert into public.shopping_lists (user_id, title, meal_plan_id)
    values (me, 'Groceries for the week of ' || to_char(first_day, 'FMMon FMDD'), plan_id) returning id into list_id;
  -- A millisecond apart, so the list keeps its store order.
  insert into public.shopping_list_items (shopping_list_id, ingredient, checked, created_at)
    select list_id, btrim(g.value->>'ingredient'), coalesce((g.value->>'checked')::boolean, false), now() + g.n * interval '1 millisecond'
    from jsonb_array_elements(payload->'groceries') with ordinality as g(value, n);
  return jsonb_build_object('meal_plan_id', plan_id, 'shopping_list_id', list_id);
end $$;
revoke all on function public.save_planner_week(jsonb) from public;
grant execute on function public.save_planner_week(jsonb) to app_user;
