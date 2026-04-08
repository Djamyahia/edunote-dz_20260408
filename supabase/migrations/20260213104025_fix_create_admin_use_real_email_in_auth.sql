/*
  # Fix create_admin_with_auth to use real email in auth.users

  1. Changes
    - If p_email is provided and valid, use it in auth.users
    - Otherwise, use the internal generated email
    - Check for email uniqueness in auth.users before creating
    - Maintain backward compatibility

  2. Security
    - Function remains SECURITY DEFINER
    - Validates school exists
    - Checks for duplicate emails in auth.users
*/

CREATE OR REPLACE FUNCTION public.create_admin_with_auth(
  p_school_id uuid,
  p_first_name text,
  p_last_name text,
  p_first_name_ar text DEFAULT NULL,
  p_last_name_ar text DEFAULT NULL,
  p_email text DEFAULT NULL,
  p_phone text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_user_id uuid;
  v_username text;
  v_temp_password text;
  v_internal_email text;
  v_auth_email text;
  v_bcrypt_hash text;
  v_counter integer := 0;
  v_activation_code text;
  v_use_real_email boolean := false;
BEGIN
  -- Validate school exists
  IF NOT EXISTS (SELECT 1 FROM schools WHERE id = p_school_id) THEN
    RAISE EXCEPTION 'School not found';
  END IF;

  -- Generate user ID
  v_user_id := gen_random_uuid();
  
  -- Generate temporary password (8 characters)
  v_temp_password := substring(md5(random()::text) from 1 for 8);
  
  -- Generate activation code (6 digits)
  v_activation_code := lpad(floor(random() * 1000000)::text, 6, '0');
  
  -- Generate username: first_initial.lastname + counter (lowercase first, then filter)
  v_username := regexp_replace(
    lower(substring(p_first_name from 1 for 1) || '.' || p_last_name),
    '[^a-z0-9.]', '', 'g'
  );
  
  -- Ensure unique username within school
  WHILE EXISTS (SELECT 1 FROM public.users WHERE username = v_username || v_counter::text AND school_id = p_school_id) LOOP
    v_counter := v_counter + 1;
  END LOOP;
  v_username := v_username || v_counter::text;
  
  -- Generate internal email for auth
  v_internal_email := v_username || '@' || p_school_id || '.edunote.local';
  
  -- Determine which email to use in auth.users
  IF p_email IS NOT NULL AND TRIM(p_email) != '' THEN
    -- Check if the real email already exists in auth.users
    IF EXISTS (SELECT 1 FROM auth.users WHERE email = TRIM(p_email)) THEN
      -- If email already exists, use internal email instead
      v_auth_email := v_internal_email;
      v_use_real_email := false;
    ELSE
      -- Use the real email
      v_auth_email := TRIM(p_email);
      v_use_real_email := true;
    END IF;
  ELSE
    -- No email provided, use internal email
    v_auth_email := v_internal_email;
    v_use_real_email := false;
  END IF;
  
  -- Hash the password
  v_bcrypt_hash := crypt(v_temp_password, gen_salt('bf'));
  
  -- Insert into auth.users (trigger will create public.users)
  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_user_meta_data, created_at, updated_at, confirmation_token, aud, role
  ) VALUES (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    v_auth_email,
    v_bcrypt_hash,
    now(),
    jsonb_build_object(
      'username', v_username,
      'first_name', p_first_name,
      'last_name', p_last_name,
      'first_name_ar', COALESCE(p_first_name_ar, ''),
      'last_name_ar', COALESCE(p_last_name_ar, ''),
      'role', 'admin',
      'school_id', p_school_id,
      'gender', '',
      'date_of_birth', NULL
    ),
    now(), now(), '', 'authenticated', 'authenticated'
  );
  
  -- Create identity record
  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(),
    v_user_id,
    v_user_id::text,
    jsonb_build_object('sub', v_user_id::text, 'email', v_auth_email),
    'email', now(), now(), now()
  );
  
  -- Update public.users with additional fields (trigger already created it)
  UPDATE public.users SET
    email = CASE WHEN p_email IS NOT NULL AND TRIM(p_email) != '' THEN p_email ELSE NULL END,
    phone = p_phone,
    password_hash = v_bcrypt_hash,
    temporary_password = v_temp_password,
    first_name_ar = COALESCE(p_first_name_ar, ''),
    last_name_ar = COALESCE(p_last_name_ar, ''),
    is_active = true,
    must_change_password = true
  WHERE id = v_user_id;
  
  -- Create activation record
  INSERT INTO account_activations (user_id, activation_code, is_activated)
  VALUES (v_user_id, v_activation_code, false)
  ON CONFLICT (user_id) DO UPDATE SET
    activation_code = EXCLUDED.activation_code,
    is_activated = false;
  
  RETURN jsonb_build_object(
    'id', v_user_id,
    'username', v_username,
    'temporary_password', v_temp_password,
    'activation_code', v_activation_code,
    'first_name', p_first_name,
    'last_name', p_last_name,
    'email', p_email,
    'auth_email', v_auth_email,
    'use_real_email', v_use_real_email
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error creating admin: % %', SQLERRM, SQLSTATE;
END;
$$;