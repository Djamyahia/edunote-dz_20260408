/*
  # Create missing auth accounts for existing users (v2)

  1. Purpose
    - Ensures all users have corresponding auth.users accounts
    - Required for edge functions and RLS policies to work properly
    - Creates auth accounts for users who don't have them yet

  2. What it does
    - Creates a function to create auth accounts for users without them
    - Handles duplicate email conflicts by generating unique emails
    - Runs the function to create all missing auth accounts
    - Ensures password hashes are properly synced

  3. Security
    - Only creates accounts for users who don't have auth accounts
    - Preserves existing password hashes
    - Does not modify existing auth accounts
*/

-- Function to create missing auth accounts with conflict handling
CREATE OR REPLACE FUNCTION create_missing_auth_accounts_safe()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  user_record RECORD;
  generated_email TEXT;
  email_exists BOOLEAN;
BEGIN
  -- Loop through all users without auth accounts
  FOR user_record IN 
    SELECT u.id, u.email, u.password_hash, u.username, u.first_name, u.last_name
    FROM users u
    LEFT JOIN auth.users au ON au.id = u.id
    WHERE au.id IS NULL
  LOOP
    -- Generate a unique email
    IF user_record.email IS NOT NULL AND user_record.email != '' THEN
      -- Check if email already exists in auth.users
      SELECT EXISTS(SELECT 1 FROM auth.users WHERE email = user_record.email) INTO email_exists;
      
      IF email_exists THEN
        -- Email exists, use username-based email
        generated_email := user_record.id || '@' || user_record.username || '.edunote.local';
      ELSE
        -- Use the user's email
        generated_email := user_record.email;
      END IF;
    ELSE
      -- No email, generate one from username
      generated_email := user_record.id || '@' || user_record.username || '.edunote.local';
    END IF;

    -- Insert into auth.users
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      role,
      aud,
      confirmation_token,
      email_change_token_new,
      recovery_token
    ) VALUES (
      user_record.id,
      '00000000-0000-0000-0000-000000000000',
      generated_email,
      user_record.password_hash,
      NOW(),
      NOW(),
      NOW(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{}'::jsonb,
      false,
      'authenticated',
      'authenticated',
      '',
      '',
      ''
    )
    ON CONFLICT (id) DO NOTHING;

    -- Insert into auth.identities
    INSERT INTO auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      gen_random_uuid(),
      user_record.id,
      jsonb_build_object(
        'sub', user_record.id::text,
        'email', generated_email,
        'email_verified', true
      ),
      'email',
      user_record.id::text,
      NOW(),
      NOW(),
      NOW()
    )
    ON CONFLICT (provider, provider_id) DO NOTHING;

  END LOOP;
END;
$$;

-- Run the function to create all missing auth accounts
SELECT create_missing_auth_accounts_safe();
