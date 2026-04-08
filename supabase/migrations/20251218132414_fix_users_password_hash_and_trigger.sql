/*
  # Fix password_hash handling in trigger and table
  
  1. Changes
    - Add default value for password_hash to prevent constraint violations
    - Update trigger to include password_hash when syncing from auth.users
    - Ensure proper synchronization between auth.users and public.users
  
  2. Security
    - Maintains data integrity
    - Ensures users can authenticate
*/

-- Add default value to password_hash column
ALTER TABLE users 
ALTER COLUMN password_hash SET DEFAULT '';

-- Update the trigger function to handle password_hash properly
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
SECURITY DEFINER
SET search_path = public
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
      COALESCE(NEW.raw_user_meta_data->>'temp_password', ''),
      NEW.created_at
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Update create_user_with_credentials to store temp password in metadata
DROP FUNCTION IF EXISTS create_user_with_credentials(uuid, text, text, text, text, text, text, date, text, text, text);

CREATE OR REPLACE FUNCTION create_user_with_credentials(
  p_school_id uuid,
  p_first_name text,
  p_last_name text,
  p_first_name_ar text,
  p_last_name_ar text,
  p_role text,
  p_gender text,
  p_date_of_birth date DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_email text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_username text;
  v_temp_password text;
  v_user_id uuid;
  v_email text;
  v_result json;
BEGIN
  -- Generate username
  v_username := generate_username(p_first_name, p_last_name, p_school_id);
  
  -- Generate temporary password
  v_temp_password := generate_temp_password();
  
  -- Generate user ID
  v_user_id := gen_random_uuid();
  
  -- Use provided email or generate internal email for students
  IF p_email IS NOT NULL AND p_email != '' THEN
    v_email := p_email;
  ELSE
    v_email := v_username || '@' || p_school_id || '.edunote.local';
  END IF;
  
  -- Create user in auth.users first (trigger will handle public.users)
  INSERT INTO auth.users (
    id,
    instance_id,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    aud,
    role
  ) VALUES (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    v_email,
    crypt(v_temp_password, gen_salt('bf')),
    now(),
    jsonb_build_object(
      'username', v_username,
      'first_name', p_first_name,
      'last_name', p_last_name,
      'role', p_role,
      'school_id', p_school_id,
      'gender', p_gender,
      'date_of_birth', p_date_of_birth,
      'temp_password', v_temp_password
    ),
    now(),
    now(),
    '',
    'authenticated',
    'authenticated'
  );
  
  -- Insert into auth.identities
  INSERT INTO auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    v_user_id,
    jsonb_build_object(
      'sub', v_user_id,
      'email', v_email
    ),
    'email',
    now(),
    now(),
    now()
  );
  
  -- Update public.users with additional fields (trigger already created basic record)
  UPDATE users SET
    phone = p_phone,
    address = p_address,
    first_name_ar = p_first_name_ar,
    last_name_ar = p_last_name_ar,
    temporary_password = v_temp_password,
    must_change_password = true,
    is_active = true,
    email_required = CASE WHEN p_role = 'student' THEN false ELSE p_email IS NOT NULL END
  WHERE id = v_user_id;
  
  -- Return user data with credentials
  SELECT json_build_object(
    'id', v_user_id,
    'username', v_username,
    'temporary_password', v_temp_password,
    'first_name', p_first_name,
    'last_name', p_last_name,
    'role', p_role,
    'email', v_email
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION create_user_with_credentials(uuid, text, text, text, text, text, text, date, text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_user_with_credentials(uuid, text, text, text, text, text, text, date, text, text, text) TO authenticated;
