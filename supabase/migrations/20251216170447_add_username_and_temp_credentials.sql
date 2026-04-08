/*
  # Add username and temporary credentials system
  
  1. New Columns
    - `username` (text, unique) - Login identifier for users
    - `temporary_password` (text) - Displayed to user for first login
    - `email_required` (boolean) - Whether email must be set on first login
  
  2. Changes
    - Add username field for all users
    - Add temporary_password to show admin/parents for first login
    - Make email nullable since students don't need email initially
    - Add function to generate unique usernames
  
  3. Security
    - Username must be unique
    - Temporary password visible only before first login
*/

-- Add new columns to users table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'username'
  ) THEN
    ALTER TABLE users ADD COLUMN username text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'temporary_password'
  ) THEN
    ALTER TABLE users ADD COLUMN temporary_password text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'email_required'
  ) THEN
    ALTER TABLE users ADD COLUMN email_required boolean DEFAULT false;
  END IF;
END $$;

-- Add unique constraint on username
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_username_key'
  ) THEN
    ALTER TABLE users ADD CONSTRAINT users_username_key UNIQUE (username);
  END IF;
END $$;

-- Make email nullable for students
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;

-- Function to generate unique username
CREATE OR REPLACE FUNCTION generate_username(
  p_first_name text,
  p_last_name text,
  p_school_id uuid
)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_base_username text;
  v_username text;
  v_counter integer := 1;
  v_exists boolean;
BEGIN
  -- Create base username from first letter of first name + last name
  v_base_username := lower(
    substring(unaccent(p_first_name) from 1 for 1) || 
    regexp_replace(unaccent(p_last_name), '[^a-zA-Z0-9]', '', 'g')
  );
  
  -- Start with base username
  v_username := v_base_username;
  
  -- Check if username exists and increment until unique
  LOOP
    SELECT EXISTS(
      SELECT 1 FROM users 
      WHERE username = v_username 
      AND school_id = p_school_id
    ) INTO v_exists;
    
    EXIT WHEN NOT v_exists;
    
    v_username := v_base_username || v_counter::text;
    v_counter := v_counter + 1;
  END LOOP;
  
  RETURN v_username;
END;
$$;

-- Function to generate random temporary password
CREATE OR REPLACE FUNCTION generate_temp_password()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_password text := '';
  v_i integer;
BEGIN
  FOR v_i IN 1..8 LOOP
    v_password := v_password || substr(v_chars, floor(random() * length(v_chars) + 1)::int, 1);
  END LOOP;
  
  RETURN v_password;
END;
$$;

-- Generate usernames for existing users without one
UPDATE users 
SET username = generate_username(first_name, last_name, school_id)
WHERE username IS NULL;

-- Generate temporary passwords for existing users
UPDATE users
SET temporary_password = generate_temp_password()
WHERE temporary_password IS NULL AND must_change_password = true;