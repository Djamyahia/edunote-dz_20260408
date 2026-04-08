/*
  # Add Automatic Auth Users Synchronization Trigger
  
  1. Purpose
    - Automatically sync auth.users to public.users when accounts are created
    - Ensures database consistency without manual intervention
    - Part of the new registration workflow
  
  2. Implementation
    - Create trigger function that copies user data from auth.users to public.users
    - Trigger fires on INSERT to auth.users table
    - Extracts role and other metadata from raw_user_meta_data
  
  3. Security
    - Function runs with SECURITY DEFINER to access auth schema
    - Only copies necessary data to public schema
*/

-- Create the trigger function to sync auth.users to public.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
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
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    username = EXCLUDED.username,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    role = EXCLUDED.role,
    school_id = EXCLUDED.school_id,
    gender = EXCLUDED.gender,
    date_of_birth = EXCLUDED.date_of_birth;
  
  RETURN NEW;
END;
$$;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA auth TO postgres, service_role;
GRANT ALL ON auth.users TO service_role;