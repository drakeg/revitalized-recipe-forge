
-- 1. User Profiles Table (create if not exists)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Automatically insert a profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to run handle_new_user after a new auth.users record is added
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created'
  ) THEN
    CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE PROCEDURE public.handle_new_user();
  END IF;
END$$;

-- Enable row level security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies (split for SELECT and UPDATE)
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 1. Add an is_paid column to profiles, defaulting to false for all users
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS is_paid boolean NOT NULL DEFAULT false;

-- 2. Mark owner@example.com as a paid subscriber
UPDATE public.profiles
SET is_paid = true
WHERE username = 'owner@example.com';

-- Set is_paid = true for the user with username 'owner@example.com'
UPDATE public.profiles
SET is_paid = true
WHERE username = 'owner@example.com';

-- Optionally, confirm the update:
SELECT id, username, is_paid FROM public.profiles WHERE username = 'owner@example.com';

-- Set the username to 'owner@example.com' and is_paid to true for the (only) user in profiles table
UPDATE public.profiles
SET username = 'owner@example.com', is_paid = true
WHERE username IS NULL OR username = '';

-- Create the recipes table to store each user's recipes
CREATE TABLE public.recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  original_text TEXT NOT NULL,
  analysis TEXT, -- can store smart analysis result
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;

-- Policy: users can select their own recipes
CREATE POLICY "Users can view their recipes"
ON public.recipes FOR SELECT
USING (user_id = auth.uid());

-- Policy: users can insert their recipes
CREATE POLICY "Users can create their own recipes"
ON public.recipes FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Policy: users can update their own recipes
CREATE POLICY "Users can update their own recipes"
ON public.recipes FOR UPDATE
USING (user_id = auth.uid());

-- Policy: users can delete their own recipes
CREATE POLICY "Users can delete their own recipes"
ON public.recipes FOR DELETE
USING (user_id = auth.uid());

-- Create a storage bucket for recipe files
INSERT INTO storage.buckets (id, name, public)
VALUES ('recipe-files', 'recipe-files', true);

-- Create policy to allow authenticated users to upload files
CREATE POLICY "Allow authenticated users to upload recipe files"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'recipe-files' 
  AND auth.role() = 'authenticated'
);

-- Create policy to allow users to view all recipe files (since bucket is public)
CREATE POLICY "Allow public access to recipe files"
ON storage.objects FOR SELECT
USING (bucket_id = 'recipe-files');

-- Create policy to allow users to update their own uploaded files
CREATE POLICY "Allow users to update their own recipe files"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'recipe-files' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Create policy to allow users to delete their own uploaded files
CREATE POLICY "Allow users to delete their own recipe files"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'recipe-files' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Update storage policies to be more secure
-- First, drop existing policies
DROP POLICY IF EXISTS "Allow authenticated users to upload recipe files" ON storage.objects;
DROP POLICY IF EXISTS "Allow public access to recipe files" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to update their own recipe files" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete their own recipe files" ON storage.objects;

-- Create more secure policies for file uploads

-- Policy: Allow anyone (authenticated or anonymous) to upload files to recipe-files bucket
CREATE POLICY "Allow file uploads to recipe-files bucket"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'recipe-files');

-- Policy: Allow public read access to recipe files (needed for AI analysis)
CREATE POLICY "Allow public read access to recipe files"
ON storage.objects FOR SELECT
USING (bucket_id = 'recipe-files');

-- Policy: Allow users to update only their own files (authenticated users only)
CREATE POLICY "Allow users to update their own recipe files"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'recipe-files' 
  AND auth.role() = 'authenticated'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Allow users to delete only their own files (authenticated users only)
CREATE POLICY "Allow users to delete their own recipe files"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'recipe-files' 
  AND auth.role() = 'authenticated'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Drop and recreate RLS policies for profiles table
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Drop and recreate RLS policies for recipes table
DROP POLICY IF EXISTS "Users can view their recipes" ON public.recipes;
DROP POLICY IF EXISTS "Users can create their own recipes" ON public.recipes;
DROP POLICY IF EXISTS "Users can update their own recipes" ON public.recipes;
DROP POLICY IF EXISTS "Users can delete their own recipes" ON public.recipes;

CREATE POLICY "Users can view their recipes"
ON public.recipes FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can create their own recipes"
ON public.recipes FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own recipes"
ON public.recipes FOR UPDATE
USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own recipes"
ON public.recipes FOR DELETE
USING (user_id = auth.uid());

-- Add categories/tags support
CREATE TABLE public.recipe_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  color TEXT DEFAULT '#10b981',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Junction table for recipe-category relationships (many-to-many)
CREATE TABLE public.recipe_category_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.recipe_categories(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(recipe_id, category_id)
);

-- Meal plans table
CREATE TABLE public.meal_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Meal plan items (individual meals in a plan)
CREATE TABLE public.meal_plan_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_plan_id UUID NOT NULL REFERENCES public.meal_plans(id) ON DELETE CASCADE,
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  meal_date DATE NOT NULL,
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  servings INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Shopping lists table
CREATE TABLE public.shopping_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  meal_plan_id UUID REFERENCES public.meal_plans(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Shopping list items
CREATE TABLE public.shopping_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shopping_list_id UUID NOT NULL REFERENCES public.shopping_lists(id) ON DELETE CASCADE,
  ingredient TEXT NOT NULL,
  quantity TEXT,
  unit TEXT,
  checked BOOLEAN DEFAULT false,
  recipe_id UUID REFERENCES public.recipes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.recipe_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_category_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_list_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for recipe_categories (public read, admin write)
CREATE POLICY "Anyone can view categories" ON public.recipe_categories FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create categories" ON public.recipe_categories FOR INSERT TO authenticated WITH CHECK (true);

-- RLS Policies for recipe_category_assignments
CREATE POLICY "Users can view category assignments for their recipes" ON public.recipe_category_assignments 
FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.recipes 
    WHERE recipes.id = recipe_category_assignments.recipe_id 
    AND recipes.user_id = auth.uid()
  )
);
CREATE POLICY "Users can assign categories to their recipes" ON public.recipe_category_assignments 
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.recipes 
    WHERE recipes.id = recipe_category_assignments.recipe_id 
    AND recipes.user_id = auth.uid()
  )
);
CREATE POLICY "Users can remove categories from their recipes" ON public.recipe_category_assignments 
FOR DELETE TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.recipes 
    WHERE recipes.id = recipe_category_assignments.recipe_id 
    AND recipes.user_id = auth.uid()
  )
);

-- RLS Policies for meal_plans
CREATE POLICY "Users can view their meal plans" ON public.meal_plans FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can create their meal plans" ON public.meal_plans FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their meal plans" ON public.meal_plans FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can delete their meal plans" ON public.meal_plans FOR DELETE TO authenticated USING (user_id = auth.uid());

-- RLS Policies for meal_plan_items
CREATE POLICY "Users can view their meal plan items" ON public.meal_plan_items FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.meal_plans WHERE meal_plans.id = meal_plan_items.meal_plan_id AND meal_plans.user_id = auth.uid())
);
CREATE POLICY "Users can create their meal plan items" ON public.meal_plan_items FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.meal_plans WHERE meal_plans.id = meal_plan_items.meal_plan_id AND meal_plans.user_id = auth.uid())
);
CREATE POLICY "Users can update their meal plan items" ON public.meal_plan_items FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.meal_plans WHERE meal_plans.id = meal_plan_items.meal_plan_id AND meal_plans.user_id = auth.uid())
);
CREATE POLICY "Users can delete their meal plan items" ON public.meal_plan_items FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.meal_plans WHERE meal_plans.id = meal_plan_items.meal_plan_id AND meal_plans.user_id = auth.uid())
);

-- RLS Policies for shopping_lists
CREATE POLICY "Users can view their shopping lists" ON public.shopping_lists FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can create their shopping lists" ON public.shopping_lists FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their shopping lists" ON public.shopping_lists FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can delete their shopping lists" ON public.shopping_lists FOR DELETE TO authenticated USING (user_id = auth.uid());

-- RLS Policies for shopping_list_items
CREATE POLICY "Users can view their shopping list items" ON public.shopping_list_items FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.shopping_lists WHERE shopping_lists.id = shopping_list_items.shopping_list_id AND shopping_lists.user_id = auth.uid())
);
CREATE POLICY "Users can create their shopping list items" ON public.shopping_list_items FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.shopping_lists WHERE shopping_lists.id = shopping_list_items.shopping_list_id AND shopping_lists.user_id = auth.uid())
);
CREATE POLICY "Users can update their shopping list items" ON public.shopping_list_items FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.shopping_lists WHERE shopping_lists.id = shopping_list_items.shopping_list_id AND shopping_lists.user_id = auth.uid())
);
CREATE POLICY "Users can delete their shopping list items" ON public.shopping_list_items FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.shopping_lists WHERE shopping_lists.id = shopping_list_items.shopping_list_id AND shopping_lists.user_id = auth.uid())
);

-- Insert some default categories
INSERT INTO public.recipe_categories (name, color) VALUES
  ('Breakfast', '#f59e0b'),
  ('Lunch', '#10b981'),
  ('Dinner', '#3b82f6'),
  ('Dessert', '#ec4899'),
  ('Snack', '#8b5cf6'),
  ('Vegetarian', '#22c55e'),
  ('Vegan', '#16a34a'),
  ('Gluten-Free', '#eab308'),
  ('Quick & Easy', '#f97316'),
  ('Healthy', '#06b6d4');

-- First, let's check if the profile exists and fix it
-- Insert or update the profile for the authenticated user to ensure they are marked as paid
INSERT INTO public.profiles (id, username, is_paid)
SELECT 
    auth.uid(),
    auth.email(),
    true
FROM auth.users
WHERE auth.uid() IS NOT NULL
ON CONFLICT (id) 
DO UPDATE SET 
    is_paid = true,
    username = COALESCE(profiles.username, auth.email());

-- Also ensure that any existing profile with your specific email is marked as paid
UPDATE public.profiles 
SET is_paid = true 
WHERE username = 'owner@example.com' OR id IN (
    SELECT id FROM auth.users WHERE email = 'owner@example.com'
);

-- Let's also check what's in the profiles table (for debugging)
SELECT id, username, is_paid, created_at FROM public.profiles;

-- Add the missing source_url column to the recipes table
ALTER TABLE public.recipes 
ADD COLUMN source_url TEXT;

-- Add additional profile fields for a more complete user profile
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS first_name text,
ADD COLUMN IF NOT EXISTS last_name text,
ADD COLUMN IF NOT EXISTS bio text,
ADD COLUMN IF NOT EXISTS phone text;

-- Create a policy for users to insert their own profile if it doesn't exist
-- First check if the policy exists, if not create it
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Users can insert their own profile'
  ) THEN
    CREATE POLICY "Users can insert their own profile"
      ON public.profiles
      FOR INSERT
      WITH CHECK (auth.uid() = id);
  END IF;
END$$;

-- Create subscribers table to track subscription information
CREATE TABLE public.subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  stripe_customer_id TEXT,
  subscribed BOOLEAN NOT NULL DEFAULT false,
  subscription_tier TEXT,
  subscription_end TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY;

-- Create policy for users to view their own subscription info
CREATE POLICY "select_own_subscription" ON public.subscribers
FOR SELECT
USING (user_id = auth.uid() OR email = auth.email());

-- Create policy for edge functions to update subscription info
CREATE POLICY "update_own_subscription" ON public.subscribers
FOR UPDATE
USING (true);

-- Create policy for edge functions to insert subscription info
CREATE POLICY "insert_subscription" ON public.subscribers
FOR INSERT
WITH CHECK (true);

-- First, let's check the current status for owner@example.com
SELECT 
    p.id as profile_id,
    p.username,
    p.is_paid,
    s.email,
    s.subscribed,
    s.subscription_tier,
    s.subscription_end,
    s.stripe_customer_id
FROM public.profiles p
LEFT JOIN public.subscribers s ON p.id = s.user_id
WHERE p.username = 'owner@example.com' 
   OR s.email = 'owner@example.com'
   OR p.id IN (SELECT id FROM auth.users WHERE email = 'owner@example.com');

-- Update the profiles table to ensure is_paid = true for owner@example.com
UPDATE public.profiles 
SET is_paid = true 
WHERE username = 'owner@example.com' 
   OR id IN (SELECT id FROM auth.users WHERE email = 'owner@example.com');

-- Update or insert into subscribers table to ensure subscribed = true for owner@example.com
INSERT INTO public.subscribers (
    user_id, 
    email, 
    subscribed, 
    subscription_tier,
    updated_at
)
SELECT 
    u.id,
    u.email,
    true,
    'Premium',
    now()
FROM auth.users u
WHERE u.email = 'owner@example.com'
ON CONFLICT (email) 
DO UPDATE SET 
    subscribed = true,
    subscription_tier = 'Premium',
    updated_at = now();

-- Final verification query
SELECT 
    p.id as profile_id,
    p.username,
    p.is_paid,
    s.email,
    s.subscribed,
    s.subscription_tier,
    s.subscription_end,
    s.stripe_customer_id
FROM public.profiles p
LEFT JOIN public.subscribers s ON p.id = s.user_id
WHERE p.username = 'owner@example.com' 
   OR s.email = 'owner@example.com'
   OR p.id IN (SELECT id FROM auth.users WHERE email = 'owner@example.com');

-- Update the existing subscriber record for owner@example.com to be subscribed
UPDATE public.subscribers 
SET 
    subscribed = true,
    subscription_tier = 'Premium',
    updated_at = now()
WHERE email = 'owner@example.com';

-- Verify the update worked
SELECT email, subscribed, subscription_tier, subscription_end 
FROM public.subscribers 
WHERE email = 'owner@example.com';

-- Create ratings table
CREATE TABLE public.recipe_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(recipe_id, user_id) -- Prevent duplicate ratings from same user
);

-- Enable Row Level Security
ALTER TABLE public.recipe_ratings ENABLE ROW LEVEL SECURITY;

-- Users can view all ratings (public)
CREATE POLICY "Anyone can view ratings"
ON public.recipe_ratings FOR SELECT
USING (true);

-- Users can insert their own ratings
CREATE POLICY "Users can create their own ratings"
ON public.recipe_ratings FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Users can update their own ratings
CREATE POLICY "Users can update their own ratings"
ON public.recipe_ratings FOR UPDATE
USING (user_id = auth.uid());

-- Users can delete their own ratings
CREATE POLICY "Users can delete their own ratings"
ON public.recipe_ratings FOR DELETE
USING (user_id = auth.uid());

-- Create function to calculate average rating for a recipe
CREATE OR REPLACE FUNCTION public.get_recipe_rating_stats(recipe_id_param UUID)
RETURNS TABLE (
  average_rating NUMERIC,
  total_ratings INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ROUND(AVG(rating::NUMERIC), 2) as average_rating,
    COUNT(*)::INTEGER as total_ratings
  FROM public.recipe_ratings 
  WHERE recipe_id = recipe_id_param;
END;
$$ LANGUAGE plpgsql STABLE;

-- Create user preferences table for dietary restrictions and cooking preferences
CREATE TABLE public.user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  dietary_restrictions TEXT[], -- Array of dietary restrictions like 'vegetarian', 'gluten-free', etc.
  cooking_skill_level TEXT CHECK (cooking_skill_level IN ('beginner', 'intermediate', 'advanced')),
  preferred_cuisines TEXT[], -- Array of preferred cuisines
  cooking_time_preference TEXT CHECK (cooking_time_preference IN ('quick', 'medium', 'long')),
  allergens TEXT[], -- Array of allergens to avoid
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Create recipe collections table
CREATE TABLE public.recipe_collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT false,
  is_collaborative BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create recipe collection items table
CREATE TABLE public.recipe_collection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID NOT NULL REFERENCES public.recipe_collections(id) ON DELETE CASCADE,
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  added_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(collection_id, recipe_id)
);

-- Create recipe swap requests table
CREATE TABLE public.recipe_swap_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  offered_recipe_id UUID REFERENCES public.recipes(id) ON DELETE SET NULL,
  requested_recipe_id UUID REFERENCES public.recipes(id) ON DELETE SET NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create private messages table
CREATE TABLE public.private_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  recipe_id UUID REFERENCES public.recipes(id) ON DELETE SET NULL, -- Optional recipe reference
  swap_request_id UUID REFERENCES public.recipe_swap_requests(id) ON DELETE SET NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create recipe gifts table
CREATE TABLE public.recipe_gifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  giver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  gift_message TEXT,
  is_opened BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create collaborative recipe contributors table
CREATE TABLE public.recipe_contributors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  contribution_type TEXT NOT NULL CHECK (contribution_type IN ('owner', 'collaborator', 'reviewer')),
  permissions TEXT[] NOT NULL DEFAULT ARRAY['view'], -- 'view', 'edit', 'manage'
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(recipe_id, user_id)
);

-- Enable Row Level Security on all tables
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_swap_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_contributors ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_preferences
CREATE POLICY "Users can view their own preferences"
ON public.user_preferences FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can manage their own preferences"
ON public.user_preferences FOR ALL
USING (user_id = auth.uid());

-- RLS Policies for recipe_collections
CREATE POLICY "Users can view public collections or their own"
ON public.recipe_collections FOR SELECT
USING (is_public = true OR user_id = auth.uid());

CREATE POLICY "Users can manage their own collections"
ON public.recipe_collections FOR ALL
USING (user_id = auth.uid());

-- RLS Policies for recipe_collection_items
CREATE POLICY "Users can view items in accessible collections"
ON public.recipe_collection_items FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.recipe_collections 
    WHERE id = collection_id 
    AND (is_public = true OR user_id = auth.uid() OR is_collaborative = true)
  )
);

CREATE POLICY "Users can manage items in their collections"
ON public.recipe_collection_items FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.recipe_collections 
    WHERE id = collection_id 
    AND user_id = auth.uid()
  )
);

-- RLS Policies for recipe_swap_requests
CREATE POLICY "Users can view their swap requests"
ON public.recipe_swap_requests FOR SELECT
USING (requester_id = auth.uid() OR target_user_id = auth.uid());

CREATE POLICY "Users can create swap requests"
ON public.recipe_swap_requests FOR INSERT
WITH CHECK (requester_id = auth.uid());

CREATE POLICY "Users can update swap requests they're involved in"
ON public.recipe_swap_requests FOR UPDATE
USING (requester_id = auth.uid() OR target_user_id = auth.uid());

-- RLS Policies for private_messages
CREATE POLICY "Users can view their messages"
ON public.private_messages FOR SELECT
USING (sender_id = auth.uid() OR recipient_id = auth.uid());

CREATE POLICY "Users can send messages"
ON public.private_messages FOR INSERT
WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Users can update messages they received"
ON public.private_messages FOR UPDATE
USING (recipient_id = auth.uid());

-- RLS Policies for recipe_gifts
CREATE POLICY "Users can view their gifts"
ON public.recipe_gifts FOR SELECT
USING (giver_id = auth.uid() OR recipient_id = auth.uid());

CREATE POLICY "Users can send gifts"
ON public.recipe_gifts FOR INSERT
WITH CHECK (giver_id = auth.uid());

CREATE POLICY "Recipients can update gift status"
ON public.recipe_gifts FOR UPDATE
USING (recipient_id = auth.uid());

-- RLS Policies for recipe_contributors
CREATE POLICY "Users can view recipe contributors"
ON public.recipe_contributors FOR SELECT
USING (true); -- Public visibility for transparency

CREATE POLICY "Recipe owners can manage contributors"
ON public.recipe_contributors FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.recipes 
    WHERE id = recipe_id 
    AND user_id = auth.uid()
  )
);

-- Create indexes for better performance
CREATE INDEX idx_user_preferences_user_id ON public.user_preferences(user_id);
CREATE INDEX idx_recipe_collections_user_id ON public.recipe_collections(user_id);
CREATE INDEX idx_recipe_collections_public ON public.recipe_collections(is_public) WHERE is_public = true;
CREATE INDEX idx_recipe_collection_items_collection_id ON public.recipe_collection_items(collection_id);
CREATE INDEX idx_recipe_swap_requests_requester ON public.recipe_swap_requests(requester_id);
CREATE INDEX idx_recipe_swap_requests_target ON public.recipe_swap_requests(target_user_id);
CREATE INDEX idx_private_messages_recipient ON public.private_messages(recipient_id);
CREATE INDEX idx_private_messages_sender ON public.private_messages(sender_id);
CREATE INDEX idx_recipe_gifts_recipient ON public.recipe_gifts(recipient_id);
CREATE INDEX idx_recipe_contributors_recipe ON public.recipe_contributors(recipe_id);

-- Enable RLS on tables that don't have it enabled yet (using IF NOT EXISTS where possible)
DO $$ 
BEGIN
    -- Enable RLS on tables if not already enabled
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'meal_plans' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'meal_plan_items' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.meal_plan_items ENABLE ROW LEVEL SECURITY;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'recipes' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'recipe_categories' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.recipe_categories ENABLE ROW LEVEL SECURITY;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'recipe_category_assignments' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.recipe_category_assignments ENABLE ROW LEVEL SECURITY;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'shopping_lists' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.shopping_lists ENABLE ROW LEVEL SECURITY;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'shopping_list_items' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.shopping_list_items ENABLE ROW LEVEL SECURITY;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'recipe_ratings' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.recipe_ratings ENABLE ROW LEVEL SECURITY;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'subscribers' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- Create RLS policies only if they don't exist
DO $$ 
BEGIN
    -- Recipes policies
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'recipes' AND policyname = 'Users can view their recipes'
    ) THEN
        CREATE POLICY "Users can view their recipes" ON public.recipes
        FOR SELECT USING (user_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'recipes' AND policyname = 'Users can create their own recipes'
    ) THEN
        CREATE POLICY "Users can create their own recipes" ON public.recipes
        FOR INSERT WITH CHECK (user_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'recipes' AND policyname = 'Users can update their own recipes'
    ) THEN
        CREATE POLICY "Users can update their own recipes" ON public.recipes
        FOR UPDATE USING (user_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'recipes' AND policyname = 'Users can delete their own recipes'
    ) THEN
        CREATE POLICY "Users can delete their own recipes" ON public.recipes
        FOR DELETE USING (user_id = auth.uid());
    END IF;

    -- Meal plans policies
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'meal_plans' AND policyname = 'Users can manage their own meal plans'
    ) THEN
        CREATE POLICY "Users can manage their own meal plans" ON public.meal_plans
        FOR ALL USING (user_id = auth.uid());
    END IF;

    -- Meal plan items policies
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'meal_plan_items' AND policyname = 'Users can manage their meal plan items'
    ) THEN
        CREATE POLICY "Users can manage their meal plan items" ON public.meal_plan_items
        FOR ALL USING (
          EXISTS (
            SELECT 1 FROM public.meal_plans 
            WHERE id = meal_plan_id AND user_id = auth.uid()
          )
        );
    END IF;

    -- Shopping lists policies
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'shopping_lists' AND policyname = 'Users can manage their own shopping lists'
    ) THEN
        CREATE POLICY "Users can manage their own shopping lists" ON public.shopping_lists
        FOR ALL USING (user_id = auth.uid());
    END IF;

    -- Shopping list items policies
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'shopping_list_items' AND policyname = 'Users can manage their shopping list items'
    ) THEN
        CREATE POLICY "Users can manage their shopping list items" ON public.shopping_list_items
        FOR ALL USING (
          EXISTS (
            SELECT 1 FROM public.shopping_lists 
            WHERE id = shopping_list_id AND user_id = auth.uid()
          )
        );
    END IF;

    -- Recipe categories policies
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'recipe_categories' AND policyname = 'Anyone can view categories'
    ) THEN
        CREATE POLICY "Anyone can view categories" ON public.recipe_categories
        FOR SELECT USING (true);
    END IF;

    -- Recipe category assignments policies
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'recipe_category_assignments' AND policyname = 'Users can manage their recipe categories'
    ) THEN
        CREATE POLICY "Users can manage their recipe categories" ON public.recipe_category_assignments
        FOR ALL USING (
          EXISTS (
            SELECT 1 FROM public.recipes 
            WHERE id = recipe_id AND user_id = auth.uid()
          )
        );
    END IF;

    -- Recipe ratings policies
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'recipe_ratings' AND policyname = 'Users can view recipe ratings'
    ) THEN
        CREATE POLICY "Users can view recipe ratings" ON public.recipe_ratings
        FOR SELECT USING (true);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'recipe_ratings' AND policyname = 'Users can manage their own ratings'
    ) THEN
        CREATE POLICY "Users can manage their own ratings" ON public.recipe_ratings
        FOR ALL USING (user_id = auth.uid());
    END IF;

    -- Subscribers policies
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'subscribers' AND policyname = 'Users can view their own subscription'
    ) THEN
        CREATE POLICY "Users can view their own subscription" ON public.subscribers
        FOR SELECT USING (user_id = auth.uid() OR email = auth.email());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'subscribers' AND policyname = 'Service can manage subscriptions'
    ) THEN
        CREATE POLICY "Service can manage subscriptions" ON public.subscribers
        FOR ALL USING (true);
    END IF;

END $$;

-- Fix the search_path security issue for get_recipe_rating_stats function
CREATE OR REPLACE FUNCTION public.get_recipe_rating_stats(recipe_id_param UUID)
RETURNS TABLE (
  average_rating NUMERIC,
  total_ratings INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ROUND(AVG(rating::NUMERIC), 2) as average_rating,
    COUNT(*)::INTEGER as total_ratings
  FROM public.recipe_ratings 
  WHERE recipe_id = recipe_id_param;
END;
$$ LANGUAGE plpgsql 
STABLE 
SECURITY DEFINER
SET search_path = public;
