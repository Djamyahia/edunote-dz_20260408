/*
  # Fix NULL raw_app_meta_data in auth.users

  ## Problem
  17 auth.users records have NULL raw_app_meta_data. GoTrue expects 
  this field to be a valid JSON object containing at minimum 
  "provider" and "providers" keys. When NULL, GoTrue crashes with 
  "Database error querying schema" during signInWithPassword.

  ## Fix
  - Set raw_app_meta_data to the correct default for all NULL records
  - Also fix the one record with provider="username" to use "email"
*/

UPDATE auth.users
SET raw_app_meta_data = jsonb_build_object(
  'provider', 'email',
  'providers', jsonb_build_array('email')
),
updated_at = now()
WHERE raw_app_meta_data IS NULL;

UPDATE auth.users
SET raw_app_meta_data = jsonb_build_object(
  'provider', 'email',
  'providers', jsonb_build_array('email')
),
updated_at = now()
WHERE raw_app_meta_data->>'provider' = 'username';
