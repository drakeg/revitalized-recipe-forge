-- The app's tables. Who may do what with them is in 0004_rules.sql.

alter table public.profiles
  add column username text unique,
  add column avatar_url text,
  add column is_paid boolean not null default false,
  add column first_name text,
  add column last_name text,
  add column bio text,
  add column phone text;

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  original_text text not null,
  analysis text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  source_url text
);

create table public.recipe_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  color text default '#10b981',
  created_at timestamptz not null default now()
);
insert into public.recipe_categories (name, color) values
  ('Breakfast', '#f59e0b'), ('Lunch', '#10b981'), ('Dinner', '#3b82f6'), ('Dessert', '#ec4899'), ('Snack', '#8b5cf6'),
  ('Vegetarian', '#22c55e'), ('Vegan', '#16a34a'), ('Gluten-Free', '#eab308'), ('Quick & Easy', '#f97316'), ('Healthy', '#06b6d4');

create table public.recipe_category_assignments (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  category_id uuid not null references public.recipe_categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (recipe_id, category_id)
);

create table public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meal_plan_items (
  id uuid primary key default gen_random_uuid(),
  meal_plan_id uuid not null references public.meal_plans (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  meal_date date not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  servings integer default 1,
  created_at timestamptz not null default now()
);

create table public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  meal_plan_id uuid references public.meal_plans (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  shopping_list_id uuid not null references public.shopping_lists (id) on delete cascade,
  ingredient text not null,
  quantity text,
  unit text,
  checked boolean default false,
  recipe_id uuid references public.recipes (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references app_auth.users (id) on delete cascade,
  email text not null unique,
  stripe_customer_id text,
  subscribed boolean not null default false,
  subscription_tier text,
  subscription_end timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.recipe_ratings (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating integer not null check (rating >= 1 and rating <= 5),
  review text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (recipe_id, user_id)
);

create table public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  dietary_restrictions text[],
  cooking_skill_level text check (cooking_skill_level in ('beginner', 'intermediate', 'advanced')),
  preferred_cuisines text[],
  cooking_time_preference text check (cooking_time_preference in ('quick', 'medium', 'long')),
  allergens text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table public.recipe_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  is_public boolean not null default false,
  is_collaborative boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recipe_collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.recipe_collections (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  added_by uuid not null references public.profiles (id) on delete cascade,
  notes text,
  created_at timestamptz not null default now(),
  unique (collection_id, recipe_id)
);

create table public.recipe_swap_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  offered_recipe_id uuid references public.recipes (id) on delete set null,
  requested_recipe_id uuid references public.recipes (id) on delete set null,
  message text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.private_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  message text not null,
  recipe_id uuid references public.recipes (id) on delete set null,
  swap_request_id uuid references public.recipe_swap_requests (id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.recipe_gifts (
  id uuid primary key default gen_random_uuid(),
  giver_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  gift_message text,
  is_opened boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.recipe_contributors (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  contribution_type text not null check (contribution_type in ('owner', 'collaborator', 'reviewer')),
  permissions text[] not null default array['view'],
  created_at timestamptz not null default now(),
  unique (recipe_id, user_id)
);

create index idx_user_preferences_user_id on public.user_preferences (user_id);
create index idx_recipe_collections_user_id on public.recipe_collections (user_id);
create index idx_recipe_collections_public on public.recipe_collections (is_public) where is_public = true;
create index idx_recipe_collection_items_collection_id on public.recipe_collection_items (collection_id);
create index idx_recipe_swap_requests_requester on public.recipe_swap_requests (requester_id);
create index idx_recipe_swap_requests_target on public.recipe_swap_requests (target_user_id);
create index idx_private_messages_recipient on public.private_messages (recipient_id);
create index idx_private_messages_sender on public.private_messages (sender_id);
create index idx_recipe_gifts_recipient on public.recipe_gifts (recipient_id);
create index idx_recipe_contributors_recipe on public.recipe_contributors (recipe_id);
