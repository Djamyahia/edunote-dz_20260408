/*
  # Fix user creation to properly create auth.users entries

  1. Changes
    - Create create_user_with_credentials function (student signature) that inserts into
      auth.users + auth.identities + public.users + students + parent_students
    - Create create_teacher_with_auth function for teacher creation
    - Backfill missing auth.users entries for existing users
    - Update login_user to use bcrypt comparison
    - Hash existing plain-text passwords

  2. Root Cause
    - No create_user_with_credentials function existed in the database
    - login_user used plain text password comparison
    - Users created only in public.users could not authenticate via Supabase Auth

  3. Security
    - All passwords now hashed with bcrypt via gen_salt('bf')
    - login_user updated to use crypt() for bcrypt comparison
    - SECURITY DEFINER with search_path = public, auth, extensions
    - auth.identities created for proper Supabase Auth flow

  4. Tables affected
    - auth.users (new entries created)
    - auth.identities (new entries created)
    - public.users (password_hash updated to bcrypt)
    - public.students (student records created)
    - public.parent_students (parent-student links created)
*/

-- =============================================
-- PART 1: Update login_user to use bcrypt
-- =============================================

CREATE OR REPLACE FUNCTION public.login_user(
  p_username text,
  p_password text,
  p_school_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user json;
BEGIN
  SELECT json_build_object(
    'id', u.id,
    'school_id', u.school_id,
    'username', u.username,
    'email', u.email,
    'phone', u.phone,
    'role', u.role,
    'first_name', u.first_name,
    'last_name', u.last_name,
    'first_name_ar', u.first_name_ar,
    'last_name_ar', u.last_name_ar,
    'is_active', u.is_active,
    'must_change_password', u.must_change_password,
    'avatar_url', u.avatar_url,
    'created_at', u.created_at,
    'last_login', u.last_login
  ) INTO v_user
  FROM users u
  WHERE u.username = p_username
  AND u.school_id = p_school_id
  AND u.password_hash = crypt(p_password, u.password_hash)
  AND u.is_active = true;

  IF v_user IS NOT NULL THEN
    UPDATE users
    SET last_login = now()
    WHERE username = p_username AND school_id = p_school_id;
  END IF;

  RETURN v_user;
END;
$$;

-- =============================================
-- PART 2: Hash existing plain-text passwords in public.users
-- =============================================

DO $$
DECLARE
  r RECORD;
  v_hashed text;
BEGIN
  FOR r IN 
    SELECT id, password_hash
    FROM public.users
    WHERE password_hash IS NOT NULL 
    AND password_hash != ''
    AND password_hash NOT LIKE '$2a$%'
    AND password_hash NOT LIKE '$2b$%'
  LOOP
    v_hashed := extensions.crypt(r.password_hash, extensions.gen_salt('bf'));
    UPDATE public.users SET password_hash = v_hashed WHERE id = r.id;
  END LOOP;
END $$;

-- =============================================
-- PART 3: Create student creation function
-- =============================================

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
  v_encrypted_password text;
  v_bcrypt_hash text;
  v_existing_parent_id uuid;
  v_parent_username text;
  v_parent_temp_password text;
  v_parent_email text;
  v_parent_is_new boolean := false;
  v_counter integer := 0;
BEGIN
  -- 1. Check for existing parent by email
  IF p_email IS NOT NULL AND TRIM(p_email) != '' THEN
    SELECT id INTO v_existing_parent_id 
    FROM public.users 
    WHERE LOWER(email) = LOWER(TRIM(p_email)) 
    AND role = 'parent'
    LIMIT 1;
  END IF;

  -- 2. Create parent if doesn't exist and email provided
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
      is_active, must_change_password
    ) VALUES (
      v_existing_parent_id, p_school_id, v_parent_username, v_parent_email,
      v_bcrypt_hash, 'parent',
      COALESCE(p_parent_first_name, 'Parent'), COALESCE(p_parent_last_name, p_last_name),
      '', '',
      true, true
    );
  END IF;

  -- 3. Create the student user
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
    address, is_active, must_change_password
  ) VALUES (
    v_user_id, p_school_id, v_username, v_internal_email, p_phone,
    v_bcrypt_hash, p_role,
    p_first_name, p_last_name, '', '',
    p_address, true, true
  );

  INSERT INTO public.students (id, date_of_birth, gender)
  VALUES (v_user_id, p_date_of_birth, p_gender)
  ON CONFLICT (id) DO NOTHING;

  -- 4. Link student to parent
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

-- =============================================
-- PART 4: Create teacher creation function
-- =============================================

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
    is_active, must_change_password
  ) VALUES (
    v_user_id, p_school_id, v_username, v_email, p_phone,
    v_bcrypt_hash, 'teacher',
    p_first_name, p_last_name, '', '',
    true, true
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

-- =============================================
-- PART 5: Backfill missing auth.users entries
-- =============================================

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

-- =============================================
-- PART 6: Sync password hashes to auth.users
-- =============================================

UPDATE auth.users a
SET encrypted_password = u.password_hash
FROM public.users u
WHERE a.id = u.id
AND u.password_hash IS NOT NULL
AND u.password_hash LIKE '$2a$%'
AND a.encrypted_password IS DISTINCT FROM u.password_hash;