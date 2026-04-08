/*
  # Fix handle_new_user trigger - skip if user already exists in public.users

  ## Problem
  ON CONFLICT DO NOTHING still tries the INSERT first, which fails the NOT NULL
  constraint on school_id before even reaching the conflict handler.

  ## Fix
  Add an explicit existence check before attempting the INSERT.
  If the user already exists in public.users, skip entirely.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Skip if user already exists in public.users (e.g. manually created accounts)
  IF EXISTS (SELECT 1 FROM public.users WHERE id = NEW.id) THEN
    RETURN NEW;
  END IF;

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
  );

  RETURN NEW;
END;
$$;
