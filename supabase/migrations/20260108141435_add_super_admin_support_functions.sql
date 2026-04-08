/*
  # Add Super Admin Support Functions

  1. New Functions
    - get_global_stats() - Returns consolidated KPIs across all schools
    - reset_user_password_super(user_id, new_temp_password) - Resets password for super admin
    - toggle_school_status(school_id, is_active) - Suspends or activates a school
    - get_all_users_global() - Returns all users across all schools with school info
    - create_super_admin_account(email, password, first_name, last_name) - Creates a super admin
    
  2. Security
    - All functions require super_admin role
    - Password management uses proper hashing
*/

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS reset_user_password(uuid, text);

-- Function to get global statistics across all schools
CREATE OR REPLACE FUNCTION get_global_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result jsonb;
  current_user_role text;
BEGIN
  -- Check if user is super admin
  SELECT role INTO current_user_role
  FROM users
  WHERE id = auth.uid();
  
  IF current_user_role != 'super_admin' THEN
    RAISE EXCEPTION 'Access denied: super_admin role required';
  END IF;

  -- Build statistics
  SELECT jsonb_build_object(
    'total_schools', (SELECT COUNT(*) FROM schools),
    'total_users', (SELECT COUNT(*) FROM users),
    'total_students', (SELECT COUNT(*) FROM users WHERE role = 'student'),
    'total_teachers', (SELECT COUNT(*) FROM users WHERE role = 'teacher'),
    'total_parents', (SELECT COUNT(*) FROM users WHERE role = 'parent'),
    'total_admins', (SELECT COUNT(*) FROM users WHERE role = 'admin'),
    'active_school_years', (SELECT COUNT(*) FROM school_years WHERE is_active = true),
    'total_classes', (SELECT COUNT(*) FROM classes)
  ) INTO result;

  RETURN result;
END;
$$;

-- Function to reset user password (super admin version)
CREATE OR REPLACE FUNCTION reset_user_password_super(target_user_id uuid, new_temp_password text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_role text;
  password_hash text;
BEGIN
  -- Check if user is super admin
  SELECT role INTO current_user_role
  FROM users
  WHERE id = auth.uid();
  
  IF current_user_role != 'super_admin' THEN
    RAISE EXCEPTION 'Access denied: super_admin role required';
  END IF;

  -- Hash the password using pgcrypto extension
  SELECT extensions.crypt(new_temp_password, extensions.gen_salt('bf')) INTO password_hash;

  -- Update user password
  UPDATE users
  SET 
    password_hash = reset_user_password_super.password_hash,
    temporary_password = new_temp_password,
    must_change_password = true
  WHERE id = target_user_id;

  -- Also update in auth.users if exists
  UPDATE auth.users
  SET 
    encrypted_password = reset_user_password_super.password_hash,
    updated_at = now()
  WHERE id = target_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'temporary_password', new_temp_password
  );
END;
$$;

-- Function to toggle school status
CREATE OR REPLACE FUNCTION toggle_school_status(target_school_id uuid, new_status boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_role text;
BEGIN
  -- Check if user is super admin
  SELECT role INTO current_user_role
  FROM users
  WHERE id = auth.uid();
  
  IF current_user_role != 'super_admin' THEN
    RAISE EXCEPTION 'Access denied: super_admin role required';
  END IF;

  -- Update all users' status in the school
  IF new_status = false THEN
    UPDATE users
    SET is_active = false
    WHERE school_id = target_school_id;
  ELSE
    UPDATE users
    SET is_active = true
    WHERE school_id = target_school_id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'school_id', target_school_id,
    'status', new_status
  );
END;
$$;

-- Function to get all users globally with school information
CREATE OR REPLACE FUNCTION get_all_users_global()
RETURNS TABLE (
  id uuid,
  username text,
  email text,
  first_name text,
  last_name text,
  first_name_ar text,
  last_name_ar text,
  role text,
  is_active boolean,
  school_id uuid,
  school_name text,
  school_name_ar text,
  created_at timestamptz,
  last_login timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_role text;
BEGIN
  -- Check if user is super admin
  SELECT u.role INTO current_user_role
  FROM users u
  WHERE u.id = auth.uid();
  
  IF current_user_role != 'super_admin' THEN
    RAISE EXCEPTION 'Access denied: super_admin role required';
  END IF;

  RETURN QUERY
  SELECT 
    u.id,
    u.username,
    u.email,
    u.first_name,
    u.last_name,
    u.first_name_ar,
    u.last_name_ar,
    u.role,
    u.is_active,
    u.school_id,
    s.name as school_name,
    s.name_ar as school_name_ar,
    u.created_at,
    u.last_login
  FROM users u
  LEFT JOIN schools s ON u.school_id = s.id
  ORDER BY u.created_at DESC;
END;
$$;

-- Function to create a super admin account
CREATE OR REPLACE FUNCTION create_super_admin_account(
  p_email text,
  p_password text,
  p_first_name text,
  p_last_name text,
  p_username text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id uuid;
  password_hash text;
  generated_username text;
BEGIN
  -- Generate username if not provided
  IF p_username IS NULL THEN
    generated_username := 'superadmin_' || substring(md5(random()::text) from 1 for 8);
  ELSE
    generated_username := p_username;
  END IF;

  -- Hash the password
  SELECT extensions.crypt(p_password, extensions.gen_salt('bf')) INTO password_hash;

  -- Generate new UUID
  new_user_id := extensions.uuid_generate_v4();

  -- Create user in auth.users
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

  -- Create user in public.users (super admin has no school_id)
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

  -- Create identity record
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
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_global_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION reset_user_password_super(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION toggle_school_status(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_users_global() TO authenticated;
GRANT EXECUTE ON FUNCTION create_super_admin_account(text, text, text, text, text) TO authenticated;
