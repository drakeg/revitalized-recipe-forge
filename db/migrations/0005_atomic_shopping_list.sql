-- Invoker privileges and existing RLS apply throughout; a failed item rolls back the list.
create function public.generate_shopping_list(plan_id uuid, payload jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare plan_title text; list_id uuid; items jsonb := payload->'items';
begin
  select title into plan_title from public.meal_plans where id = plan_id;
  if not found then raise exception 'Meal plan not available' using errcode = '42501'; end if;
  if jsonb_typeof(items) is distinct from 'array' then raise exception 'Invalid ingredients'; end if;
  if jsonb_array_length(items) not between 1 and 1000 then raise exception 'Select between 1 and 1000 ingredients'; end if;
  if exists (
    select 1 from jsonb_to_recordset(items) as i(recipe_id uuid, ingredient text, quantity text, unit text)
    where i.ingredient is null or btrim(i.ingredient) = '' or not exists (
      select 1 from public.meal_plan_items m where m.meal_plan_id = plan_id and m.recipe_id = i.recipe_id
    )
  ) then raise exception 'Invalid ingredient or recipe outside the meal plan'; end if;
  insert into public.shopping_lists(user_id, title, meal_plan_id)
    values (app_auth.uid(), 'Shopping for ' || plan_title, plan_id) returning id into list_id;
  insert into public.shopping_list_items(shopping_list_id, ingredient, quantity, unit, recipe_id)
    select list_id, btrim(i.ingredient), i.quantity, i.unit, i.recipe_id
    from jsonb_to_recordset(items) as i(recipe_id uuid, ingredient text, quantity text, unit text);
  return list_id;
end $$;
revoke all on function public.generate_shopping_list(uuid, jsonb) from public;
grant execute on function public.generate_shopping_list(uuid, jsonb) to app_user;
