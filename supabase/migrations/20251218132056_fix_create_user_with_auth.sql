/*
  # Fix user creation to include auth.users
  
  1. Changes
    - Update create_user_with_credentials to also create in auth.users
    - Use pgcrypto extension for password hashing
    - Ensure both tables are synchronized
  
  2. Security
    - Maintains SECURITY DEFINER for auth.users access
    - Proper password hashing with crypt function
*/

-- Ensure pgcrypto extension is enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Drop and recreate the function with auth.users creation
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
  
  -- Create user in auth.users first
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
      'date_of_birth', p_date_of_birth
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
  
  -- Create user in public.users (trigger will handle this but we do it explicitly for compatibility)
  INSERT INTO users (
    id,
    school_id,
    first_name,
    last_name,
    first_name_ar,
    last_name_ar,
    role,
    gender,
    date_of_birth,
    phone,
    address,
    email,
    username,
    password_hash,
    temporary_password,
    must_change_password,
    is_active,
    email_required
  ) VALUES (
    v_user_id,
    p_school_id,
    p_first_name,
    p_last_name,
    p_first_name_ar,
    p_last_name_ar,
    p_role,
    p_gender,
    p_date_of_birth,
    p_phone,
    p_address,
    v_email,
    v_username,
    v_temp_password,
    v_temp_password,
    true,
    true,
    CASE WHEN p_role = 'student' THEN false ELSE p_email IS NOT NULL END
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
