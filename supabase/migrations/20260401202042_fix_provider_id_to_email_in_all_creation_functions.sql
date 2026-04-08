/*
  # Fix provider_id in all user creation functions

  ## Problem
  GoTrue requires auth.identities.provider_id = email address for the 'email' provider.
  All user creation functions were inserting provider_id = user_id (UUID), which causes
  "Database error querying schema" on signInWithPassword.

  ## Fix
  Update create_user_with_credentials, create_teacher_with_auth, create_admin_with_auth
  to use the actual email address as provider_id.
*/

-- Fix create_user_with_credentials
CREATE OR REPLACE FUNCTION public.create_user_with_credentials(
  p_first_name text,
  p_last_name text,
  p_email text,
  p_school_id uuid,
  p_role text,
  p_gender text DEFAULT NULL,
  p_date_of_birth date DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_parent_first_name text DEFAULT NULL,
  p_parent_last_name text DEFAULT NULL
)
RETURNS jsonb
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
  v_existing_parent_id uuid;
  v_parent_username text;
  v_parent_temp_password text;
  v_parent_email text;
  v_parent_internal_email text;
  v_parent_is_new boolean := false;
  v_counter integer := 0;
BEGIN
  IF p_email IS NOT NULL AND TRIM(p_email) != '' THEN
    SELECT id INTO v_existing_parent_id
    FROM public.users
    WHERE LOWER(email) = LOWER(TRIM(p_email))
      AND role = 'parent'
    LIMIT 1;
  END IF;

  IF v_existing_parent_id IS NULL AND p_email IS NOT NULL AND TRIM(p_email) != '' THEN
    v_parent_is_new := true;
    v_existing_parent_id := gen_random_uuid();
    v_parent_temp_password := substring(md5(random()::text) from 1 for 8);
    v_parent_email := LOWER(TRIM(p_email));
    v_counter := 0;

    v_parent_username := lower(
      regexp_replace(
        substring(COALESCE(p_parent_first_name, 'parent') from 1 for 1)
        || '.'
        || COALESCE(p_parent_last_name, p_last_name),
        '[^a-z0-9.]', '', 'g'
      )
    );

    WHILE EXISTS (
      SELECT 1 FROM public.users
      WHERE username = v_parent_username || v_counter::text
        AND school_id = p_school_id
    ) LOOP
      v_counter := v_counter + 1;
    END LOOP;
    v_parent_username := v_parent_username || v_counter::text;

    v_parent_internal_email := v_existing_parent_id::text || '@' || v_parent_username || '.edunote.local';
    v_bcrypt_hash := crypt(v_parent_temp_password, gen_salt('bf'));

    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password, email_confirmed_at,
      raw_user_meta_data, created_at, updated_at, confirmation_token, aud, role
    ) VALUES (
      v_existing_parent_id,
      '00000000-0000-0000-0000-000000000000',
      v_parent_internal_email,
      v_bcrypt_hash,
      now(),
      jsonb_build_object(
        'username', v_parent_username,
        'first_name', COALESCE(p_parent_first_name, 'Parent'),
        'last_name', COALESCE(p_parent_last_name, p_last_name),
        'role', 'parent',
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
      v_existing_parent_id,
      v_parent_internal_email,
      jsonb_build_object('sub', v_existing_parent_id::text, 'email', v_parent_internal_email),
      'email', now(), now(), now()
    );

    UPDATE public.users SET
      password_hash = v_bcrypt_hash,
      temporary_password = v_parent_temp_password,
      is_active = true,
      must_change_password = true
    WHERE id = v_existing_parent_id;
  END IF;

  v_user_id := gen_random_uuid();
  v_temp_password := substring(md5(random()::text) from 1 for 8);
  v_counter := 0;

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
      'role', p_role,
      'school_id', p_school_id,
      'gender', COALESCE(p_gender, ''),
      'date_of_birth', p_date_of_birth
    ),
    now(), now(), '', 'authenticated', 'authenticated'
  );

  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(),
    v_user_id,
    v_internal_email,
    jsonb_build_object('sub', v_user_id::text, 'email', v_internal_email),
    'email', now(), now(), now()
  );

  UPDATE public.users SET
    phone = p_phone,
    address = p_address,
    password_hash = v_bcrypt_hash,
    temporary_password = v_temp_password,
    is_active = true,
    must_change_password = true
  WHERE id = v_user_id;

  INSERT INTO public.students (id, date_of_birth, gender)
  VALUES (v_user_id, p_date_of_birth, p_gender)
  ON CONFLICT (id) DO NOTHING;

  IF v_existing_parent_id IS NOT NULL THEN
    INSERT INTO public.parent_students (parent_id, student_id, relationship)
    VALUES (v_existing_parent_id, v_user_id, 'parent')
    ON CONFLICT (parent_id, student_id) DO NOTHING;
  END IF;

  RETURN jsonb_build_object(
    'id', v_user_id,
    'username', v_username,
    'temporary_password', v_temp_password,
    'parent_is_new', v_parent_is_new,
    'parent_username', v_parent_username,
    'parent_temporary_password', v_parent_temp_password
  );

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error creating student: % %', SQLERRM, SQLSTATE;
END;
$$;


-- Fix create_teacher_with_auth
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
    v_internal_email,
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


-- Fix create_admin_with_auth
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
SET search_path TO 'public', 'auth', 'extensions'
AS $$
DECLARE
  v_user_id uuid;
  v_username text;
  v_base_username text;
  v_temp_password text;
  v_internal_email text;
  v_bcrypt_hash text;
  v_counter integer := 0;
  v_activation_code text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM schools WHERE id = p_school_id) THEN
    RAISE EXCEPTION 'School not found';
  END IF;

  v_user_id := gen_random_uuid();
  v_temp_password := substring(md5(random()::text) from 1 for 8);
  v_activation_code := lpad(floor(random() * 1000000)::text, 6, '0');

  v_base_username := regexp_replace(
    lower(substring(p_first_name from 1 for 1) || '.' || p_last_name),
    '[^a-z0-9.]', '', 'g'
  );

  v_username := v_base_username || v_counter::text;

  WHILE EXISTS (SELECT 1 FROM public.users WHERE username = v_username) LOOP
    v_counter := v_counter + 1;
    v_username := v_base_username || v_counter::text;
  END LOOP;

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
      'first_name_ar', COALESCE(p_first_name_ar, ''),
      'last_name_ar', COALESCE(p_last_name_ar, ''),
      'role', 'admin',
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
    v_internal_email,
    jsonb_build_object('sub', v_user_id::text, 'email', v_internal_email),
    'email', now(), now(), now()
  );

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
    'email', p_email
  );

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error creating admin: % %', SQLERRM, SQLSTATE;
END;
$$;
