/*
  # Fix Mutable search_path on All Functions

  ## Summary
  Adds SET search_path = public, extensions to all functions that are missing it.
  This prevents search_path injection attacks where a malicious schema could shadow
  functions or tables used by these functions.

  ## Functions Fixed
  All 35 public functions that were missing search_path configuration.

  ## Security
  - Prevents search_path injection attacks
  - Functions with SECURITY DEFINER are especially important to fix
*/

-- Fix functions that have DEFAULT parameters by dropping and recreating

DROP FUNCTION IF EXISTS public.create_school_year(uuid, text, date, date, boolean);
DROP FUNCTION IF EXISTS public.create_super_admin_account(text, text, text, text, text);
DROP FUNCTION IF EXISTS public.get_user_info_by_details(uuid, text, text, date);
DROP FUNCTION IF EXISTS public.repair_student_class_ids(uuid);
DROP FUNCTION IF EXISTS public.get_class_grades_for_exam(text, uuid, uuid, integer, date);
DROP FUNCTION IF EXISTS public.get_student_grades(uuid, integer, uuid);

-- Use ALTER FUNCTION for functions without DEFAULT params where possible
ALTER FUNCTION public.clear_default_subjects(uuid) SET search_path = public, extensions;
ALTER FUNCTION public.create_default_subjects_for_school() SET search_path = public, extensions;
ALTER FUNCTION public.delete_school_year(uuid, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.duplicate_classes_to_new_year(uuid, uuid, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.duplicate_schedules_to_new_year(uuid, uuid, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.duplicate_school_year_data(uuid, uuid, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.duplicate_student_enrollments_to_new_year(uuid, uuid, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.duplicate_teacher_assignments_to_new_year(uuid, uuid, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.enroll_student(uuid, uuid, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.ensure_single_active_year() SET search_path = public, extensions;
ALTER FUNCTION public.generate_temp_password() SET search_path = public, extensions;
ALTER FUNCTION public.generate_username(text, text, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.get_active_school_year(uuid) SET search_path = public, extensions;
ALTER FUNCTION public.get_all_users_global() SET search_path = public, extensions;
ALTER FUNCTION public.get_classes_for_school_year(uuid, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.get_global_stats() SET search_path = public, extensions;
ALTER FUNCTION public.get_school_years(uuid) SET search_path = public, extensions;
ALTER FUNCTION public.get_school_years_for_school(uuid) SET search_path = public, extensions;
ALTER FUNCTION public.get_student_report_cards(uuid, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.get_subject_appreciations(uuid) SET search_path = public, extensions;
ALTER FUNCTION public.notify_parent_of_absence() SET search_path = public, extensions;
ALTER FUNCTION public.request_username_recovery(text) SET search_path = public, extensions;
ALTER FUNCTION public.reset_user_password_super(uuid, text) SET search_path = public, extensions;
ALTER FUNCTION public.seed_default_subjects_for_school(uuid) SET search_path = public, extensions;
ALTER FUNCTION public.set_active_school_year(uuid, uuid) SET search_path = public, extensions;
ALTER FUNCTION public.toggle_school_status(uuid, boolean) SET search_path = public, extensions;
ALTER FUNCTION public.update_school_year(uuid, uuid, text, date, date) SET search_path = public, extensions;
ALTER FUNCTION public.verify_and_update_password(text, text, uuid) SET search_path = public, extensions;

-- Recreate functions that had DEFAULT parameters or needed to be dropped

CREATE OR REPLACE FUNCTION public.create_school_year(
  p_user_id uuid,
  p_name text,
  p_start_date date,
  p_end_date date,
  p_is_active boolean DEFAULT false
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $function$
DECLARE
  v_user_school_id uuid;
  v_user_role text;
  v_new_year_id uuid;
  v_result json;
BEGIN
  SELECT school_id, role INTO v_user_school_id, v_user_role
  FROM users
  WHERE id = p_user_id;
  
  IF v_user_school_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  IF v_user_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can create school years';
  END IF;
  
  IF p_is_active THEN
    UPDATE school_years 
    SET is_active = false 
    WHERE school_id = v_user_school_id;
  END IF;
  
  INSERT INTO school_years (school_id, name, start_date, end_date, is_active)
  VALUES (v_user_school_id, p_name, p_start_date, p_end_date, p_is_active)
  RETURNING id INTO v_new_year_id;
  
  SELECT json_build_object(
    'id', id,
    'school_id', school_id,
    'name', name,
    'start_date', start_date,
    'end_date', end_date,
    'is_active', is_active,
    'created_at', created_at
  ) INTO v_result
  FROM school_years
  WHERE id = v_new_year_id;
  
  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_super_admin_account(
  p_email text,
  p_password text,
  p_first_name text,
  p_last_name text,
  p_username text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $function$
DECLARE
  new_user_id uuid;
  password_hash text;
  generated_username text;
BEGIN
  IF p_username IS NULL THEN
    generated_username := 'superadmin_' || substring(md5(random()::text) from 1 for 8);
  ELSE
    generated_username := p_username;
  END IF;

  SELECT extensions.crypt(p_password, extensions.gen_salt('bf')) INTO password_hash;

  new_user_id := extensions.uuid_generate_v4();

  INSERT INTO auth.users (
    id,
    instance_id,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    role,
    aud,
    confirmation_token,
    email_change_token_new,
    recovery_token
  ) VALUES (
    new_user_id,
    '00000000-0000-0000-0000-000000000000',
    p_email,
    password_hash,
    now(),
    now(),
    now(),
    'authenticated',
    'authenticated',
    '',
    '',
    ''
  );

  INSERT INTO users (
    id,
    school_id,
    username,
    email,
    password_hash,
    role,
    first_name,
    last_name,
    is_active,
    must_change_password
  ) VALUES (
    new_user_id,
    NULL,
    generated_username,
    p_email,
    password_hash,
    'super_admin',
    p_first_name,
    p_last_name,
    true,
    false
  );

  INSERT INTO auth.identities (
    id,
    user_id,
    provider_id,
    provider,
    identity_data,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    extensions.uuid_generate_v4(),
    new_user_id,
    new_user_id,
    'email',
    jsonb_build_object('sub', new_user_id, 'email', p_email),
    now(),
    now(),
    now()
  );

  RETURN jsonb_build_object(
    'success', true,
    'user_id', new_user_id,
    'username', generated_username,
    'email', p_email
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_user_info_by_details(
  p_admin_id uuid,
  p_first_name text,
  p_last_name text,
  p_date_of_birth date DEFAULT NULL::date
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $function$
DECLARE
  v_admin_school_id uuid;
  v_result json;
BEGIN
  SELECT school_id INTO v_admin_school_id
  FROM users
  WHERE id = p_admin_id AND role = 'admin';
  
  IF v_admin_school_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: User is not an admin';
  END IF;
  
  SELECT json_agg(
    json_build_object(
      'id', u.id,
      'username', u.username,
      'first_name', u.first_name,
      'last_name', u.last_name,
      'role', u.role,
      'date_of_birth', COALESCE(u.date_of_birth::text, 'N/A')
    )
  )
  INTO v_result
  FROM users u
  WHERE u.school_id = v_admin_school_id
    AND LOWER(u.first_name) = LOWER(p_first_name)
    AND LOWER(u.last_name) = LOWER(p_last_name)
    AND (p_date_of_birth IS NULL OR u.date_of_birth = p_date_of_birth)
    AND u.is_active = true;
  
  RETURN COALESCE(v_result, '[]'::json);
END;
$function$;

CREATE OR REPLACE FUNCTION public.repair_student_class_ids(
  p_school_year_id uuid DEFAULT NULL::uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $function$
DECLARE
  updated_count integer;
  result jsonb;
BEGIN
  IF p_school_year_id IS NOT NULL THEN
    UPDATE students s
    SET class_id = ce.class_id
    FROM class_enrollments ce
    WHERE s.id = ce.student_id
      AND ce.school_year_id = p_school_year_id
      AND (
        s.class_id IS NULL 
        OR s.class_id != ce.class_id
        OR NOT EXISTS (
          SELECT 1 FROM classes c 
          WHERE c.id = s.class_id 
          AND c.school_year_id = p_school_year_id
        )
      );
  ELSE
    UPDATE students s
    SET class_id = ce.class_id
    FROM (
      SELECT DISTINCT ON (ce.student_id)
        ce.student_id,
        ce.class_id
      FROM class_enrollments ce
      JOIN school_years sy ON ce.school_year_id = sy.id
      ORDER BY ce.student_id, sy.is_active DESC, sy.end_date DESC
    ) ce
    WHERE s.id = ce.student_id
      AND s.class_id != ce.class_id;
  END IF;
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  result := jsonb_build_object(
    'success', true,
    'students_updated', updated_count,
    'message', format('Successfully updated %s student class assignments', updated_count)
  );
  
  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_class_grades_for_exam(
  p_exam_name text,
  p_subject_id uuid,
  p_class_id uuid,
  p_trimester integer,
  p_date date
)
RETURNS TABLE(grade_value numeric)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $function$
  SELECT grade_value
  FROM grades
  WHERE exam_name = p_exam_name
    AND subject_id = p_subject_id
    AND class_id = p_class_id
    AND trimester = p_trimester
    AND date = p_date
    AND grade_value > 0;
$function$;

CREATE OR REPLACE FUNCTION public.get_student_grades(
  p_student_id uuid,
  p_trimester integer,
  p_school_year_id uuid
)
RETURNS TABLE(exam_name text, grade_value numeric, coefficient integer, date date, subject_id uuid, subject_name text, subject_name_ar text, class_id uuid)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $function$
  SELECT 
    g.exam_name,
    g.grade_value,
    g.coefficient,
    g.date,
    g.subject_id,
    s.name as subject_name,
    s.name_ar as subject_name_ar,
    g.class_id
  FROM grades g
  JOIN subjects s ON s.id = g.subject_id
  WHERE g.student_id = p_student_id
    AND g.trimester = p_trimester
    AND g.school_year_id = p_school_year_id
  ORDER BY s.name, g.date;
$function$;
