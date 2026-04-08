/*
  # Fix handle_new_user trigger to not overwrite existing users

  ## Problem
  The trigger on auth.users fires on INSERT and tries to upsert into public.users.
  When creating auth accounts for users that already exist in public.users,
  the ON CONFLICT DO UPDATE overwrites their data with empty/null values from
  raw_user_meta_data (which is empty '{}' for manually created auth accounts).
  This causes NOT NULL constraint violations on school_id.

  ## Fix
  Change ON CONFLICT to DO NOTHING when the user already exists in public.users.
  This way:
  - New users created via auth signup: the trigger creates the public.users row
  - Existing users getting a new auth account: the trigger does nothing (data preserved)
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.users (
    id,
    email,
    username,
    first_name,
    last_name,
    role,
    school_id,
    gender,
    date_of_birth,
    created_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', ''),
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student'),
    COALESCE((NEW.raw_user_meta_data->>'school_id')::uuid, NULL),
    COALESCE(NEW.raw_user_meta_data->>'gender', ''),
    COALESCE((NEW.raw_user_meta_data->>'date_of_birth')::date, NULL),
    NEW.created_at
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;
