/*
  # Fix Trigger to Copy Password Hash Correctly

  1. Problem
    - handle_new_user trigger was copying plain text password from metadata
    - Should copy the hashed password from auth.users.encrypted_password
    
  2. Changes
    - Update trigger to copy encrypted_password to password_hash
    - This ensures new users have properly hashed passwords
    
  3. Security
    - Passwords are now properly hashed in public.users
    - Compatible with login_user verification
*/

-- Update the trigger function to copy the hashed password
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
SECURITY DEFINER
SET search_path = public, extensions
LANGUAGE plpgsql
AS $$
BEGIN
  -- Only insert if not exists (to avoid conflicts with direct inserts)
  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = NEW.id) THEN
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
      password_hash,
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
      -- Copy the HASHED password from auth.users, not the plain text from metadata
      NEW.encrypted_password,
      NEW.created_at
    );
  END IF;
  
  RETURN NEW;
END;
$$;
