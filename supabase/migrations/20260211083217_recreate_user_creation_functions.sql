/*
  # Recreate user creation functions properly

  1. Changes
    - Drop ALL overloads of create_user_with_credentials to avoid ambiguity
    - Create single create_user_with_credentials function for student creation
      that creates auth.users + auth.identities + public.users + students + parent linking
    - Create create_teacher_with_auth function for teacher creation

  2. Tables affected
    - auth.users, auth.identities, public.users, public.students, public.parent_students
*/

-- Drop all overloads
DROP FUNCTION IF EXISTS public.create_user_with_credentials(text, text, text, uuid, text, text, date, text, text);
DROP FUNCTION IF EXISTS public.create_user_with_credentials(text, text, text, uuid, text, text, date, text, text, text, text);
DROP FUNCTION IF EXISTS public.create_user_with_credentials(uuid, text, text, text, text, text, text, date, text, text, text);

-- Create the unified student creation function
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
SET search_path = public, auth, extensions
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

    v_parent_username := lower(
      regexp_replace(
        substring(COALESCE(p_parent_first_name, 'parent') from 1 for 1)
        || '.'
        || COALESCE(p_parent_last_name, p_last_name),
        '[^a-z0-9.]', '', 'g'
      )
    );

    WHILE EXISTS (SELECT 1 FROM public.users WHERE username = v_parent_username || v_counter::text AND school_id = p_school_id) LOOP
      v_counter := v_counter + 1;
    END LOOP;
    v_parent_username := v_parent_username || v_counter::text;

    v_bcrypt_hash := crypt(v_parent_temp_password, gen_salt('bf'));

    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password, email_confirmed_at,
      raw_user_meta_data, created_at, updated_at, confirmation_token, aud, role
    ) VALUES (
      v_existing_parent_id,
      '00000000-0000-0000-0000-000000000000',
      v_parent_email,
      v_bcrypt_hash,
      now(),
      jsonb_build_object(
        'username', v_parent_username,
        'first_name', COALESCE(p_parent_first_name, 'Parent'),
        'last_name', COALESCE(p_parent_last_name, p_last_name),
        'role', 'parent',
        'school_id', p_school_id
      ),
      now(), now(), '', 'authenticated', 'authenticated'
    );

    INSERT INTO auth.identities (
      id, user_id, provider_id, identity_data, provider,
      last_sign_in_at, created_at, updated_at
    ) VALUES (
      gen_random_uuid(),
      v_existing_parent_id,
      v_existing_parent_id::text,
      jsonb_build_object('sub', v_existing_parent_id::text, 'email', v_parent_email),
      'email', now(), now(), now()
    );

    INSERT INTO public.users (
      id, school_id, username, email, password_hash, role,
      first_name, last_name, first_name_ar, last_name_ar,
      is_active, must_change_password, temporary_password
    ) VALUES (
      v_existing_parent_id, p_school_id, v_parent_username, v_parent_email,
      v_bcrypt_hash, 'parent',
      COALESCE(p_parent_first_name, 'Parent'), COALESCE(p_parent_last_name, p_last_name),
      '', '',
      true, true, v_parent_temp_password
    );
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

  WHILE EXISTS (SELECT 1 FROM public.users WHERE username = v_username || v_counter::text AND school_id = p_school_id) LOOP
    v_counter := v_counter + 1;
  END LOOP;
  v_username := v_username || v_counter::text;

  v_internal_email := v_username || '@' || p_school_id || '.edunote.local';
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
      'school_id', p_school_id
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

  INSERT INTO public.users (
    id, school_id, username, email, phone, password_hash, role,
    first_name, last_name, first_name_ar, last_name_ar,
    address, is_active, must_change_password, temporary_password,
    gender, date_of_birth
  ) VALUES (
    v_user_id, p_school_id, v_username, v_internal_email, p_phone,
    v_bcrypt_hash, p_role,
    p_first_name, p_last_name, '', '',
    p_address, true, true, v_temp_password,
    p_gender, p_date_of_birth
  );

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
    'parent_temporary_password', v_parent_temp_password
  );

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error creating student: % %', SQLERRM, SQLSTATE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_user_with_credentials(text, text, text, uuid, text, text, date, text, text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION public.create_user_with_credentials(text, text, text, uuid, text, text, date, text, text, text, text) TO authenticated;

-- Create teacher creation function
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
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_user_id uuid;
  v_username text;
  v_temp_password text;
  v_email text;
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

  WHILE EXISTS (SELECT 1 FROM public.users WHERE username = v_username || v_counter::text AND school_id = p_school_id) LOOP
    v_counter := v_counter + 1;
  END LOOP;
  v_username := v_username || v_counter::text;

  IF p_email IS NOT NULL AND p_email != '' THEN
    v_email := LOWER(TRIM(p_email));
  ELSE
    v_email := v_username || '@' || p_school_id || '.edunote.local';
  END IF;

  v_bcrypt_hash := crypt(v_temp_password, gen_salt('bf'));

  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_user_meta_data, created_at, updated_at, confirmation_token, aud, role
  ) VALUES (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    v_email,
    v_bcrypt_hash,
    now(),
    jsonb_build_object(
      'username', v_username,
      'first_name', p_first_name,
      'last_name', p_last_name,
      'role', 'teacher',
      'school_id', p_school_id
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
    jsonb_build_object('sub', v_user_id::text, 'email', v_email),
    'email', now(), now(), now()
  );

  INSERT INTO public.users (
    id, school_id, username, email, phone, password_hash, role,
    first_name, last_name, first_name_ar, last_name_ar,
    is_active, must_change_password, temporary_password
  ) VALUES (
    v_user_id, p_school_id, v_username, v_email, p_phone,
    v_bcrypt_hash, 'teacher',
    p_first_name, p_last_name, '', '',
    true, true, v_temp_password
  );

  SELECT json_build_object(
    'id', v_user_id,
    'username', v_username,
    'temporary_password', v_temp_password,
    'email', v_email
  ) INTO v_result;

  RETURN v_result;

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error creating teacher: % %', SQLERRM, SQLSTATE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_teacher_with_auth(uuid, text, text, text, text) TO authenticated;

-- Backfill missing auth.users entries
DO $$
DECLARE
  r RECORD;
  v_email text;
BEGIN
  FOR r IN
    SELECT u.id, u.email, u.username, u.first_name, u.last_name,
           u.role, u.school_id, u.password_hash
    FROM public.users u
    LEFT JOIN auth.users a ON a.id = u.id
    WHERE a.id IS NULL
    AND u.password_hash IS NOT NULL
    AND u.password_hash != ''
  LOOP
    IF r.email IS NOT NULL AND r.email != '' THEN
      v_email := r.email;
    ELSE
      v_email := COALESCE(r.username, r.id::text) || '@' || COALESCE(r.school_id::text, 'unknown') || '.edunote.local';
    END IF;

    BEGIN
      INSERT INTO auth.users (
        id, instance_id, email, encrypted_password, email_confirmed_at,
        raw_user_meta_data, created_at, updated_at, confirmation_token, aud, role
      ) VALUES (
        r.id,
        '00000000-0000-0000-0000-000000000000',
        v_email,
        r.password_hash,
        now(),
        jsonb_build_object(
          'username', COALESCE(r.username, ''),
          'first_name', COALESCE(r.first_name, ''),
          'last_name', COALESCE(r.last_name, ''),
          'role', COALESCE(r.role, 'student'),
          'school_id', r.school_id
        ),
        now(), now(), '', 'authenticated', 'authenticated'
      );

      INSERT INTO auth.identities (
        id, user_id, provider_id, identity_data, provider,
        last_sign_in_at, created_at, updated_at
      ) VALUES (
        gen_random_uuid(),
        r.id,
        r.id::text,
        jsonb_build_object('sub', r.id::text, 'email', v_email),
        'email', now(), now(), now()
      );
    EXCEPTION
      WHEN unique_violation THEN
        RAISE NOTICE 'Skipping user % due to conflict', r.id;
        CONTINUE;
    END;
  END LOOP;
END $$;

-- Sync password hashes to auth.users
UPDATE auth.users a
SET encrypted_password = u.password_hash
FROM public.users u
WHERE a.id = u.id
AND u.password_hash IS NOT NULL
AND u.password_hash LIKE '$2a$%'
AND a.encrypted_password IS DISTINCT FROM u.password_hash;