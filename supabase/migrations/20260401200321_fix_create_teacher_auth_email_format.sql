/*
  # Fix create_teacher_with_auth email format

  Teacher auth email was: {username}@{schoolId}.edunote.local (WRONG)
  Must be: {userId}@{username}.edunote.local (CORRECT)
*/

CREATE OR REPLACE FUNCTION public.create_teacher_with_auth(
  p_school_id uuid,
  p_first_name text,
  p_last_name text,
  p_email text DEFAULT NULL,
  p_phone text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'extensions'
AS $$
DECLARE
  v_user_id uuid;
  v_username text;
  v_temp_password text;
  v_internal_email text;
  v_bcrypt_hash text;
  v_result json;
  v_counter integer := 0;
BEGIN
  v_user_id := gen_random_uuid();
  v_temp_password := substring(md5(random()::text) from 1 for 8);

  v_username := lower(
    regexp_replace(
      substring(p_first_name from 1 for 1) || '.' || p_last_name,
      '[^a-z0-9.]', '', 'g'
    )
  );

  WHILE EXISTS (
    SELECT 1 FROM public.users
    WHERE username = v_username || v_counter::text
      AND school_id = p_school_id
  ) LOOP
    v_counter := v_counter + 1;
  END LOOP;
  v_username := v_username || v_counter::text;

  -- Always use internal format: {userId}@{username}.edunote.local
  v_internal_email := v_user_id::text || '@' || v_username || '.edunote.local';
  v_bcrypt_hash := crypt(v_temp_password, gen_salt('bf'));

  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_user_meta_data, created_at, updated_at, confirmation_token, aud, role
  ) VALUES (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    v_internal_email,
    v_bcrypt_hash,
    now(),
    jsonb_build_object(
      'username', v_username,
      'first_name', p_first_name,
      'last_name', p_last_name,
      'role', 'teacher',
      'school_id', p_school_id,
      'gender', '',
      'date_of_birth', NULL
    ),
    now(), now(), '', 'authenticated', 'authenticated'
  );

  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(),
    v_user_id,
    v_user_id::text,
    jsonb_build_object('sub', v_user_id::text, 'email', v_internal_email),
    'email', now(), now(), now()
  );

  UPDATE public.users SET
    email = CASE WHEN p_email IS NOT NULL AND TRIM(p_email) != '' THEN p_email ELSE NULL END,
    phone = p_phone,
    password_hash = v_bcrypt_hash,
    temporary_password = v_temp_password,
    is_active = true,
    must_change_password = true
  WHERE id = v_user_id;

  SELECT json_build_object(
    'id', v_user_id,
    'username', v_username,
    'temporary_password', v_temp_password,
    'email', v_internal_email
  ) INTO v_result;

  RETURN v_result;

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error creating teacher: % %', SQLERRM, SQLSTATE;
END;
$$;
