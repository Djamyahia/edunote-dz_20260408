/*
  # Update Super Admin Functions to Accept User ID

  1. Overview
    - Create new versions of super admin functions that accept p_user_id parameter
    - This allows super admins to use these functions without relying on auth.uid()
    - Previous versions remain for backward compatibility

  2. Updated Functions
    - `super_admin_get_global_stats` - Get global stats with user ID
    - `super_admin_reset_user_password` - Reset password with user ID
    - `super_admin_toggle_school_status` - Toggle school status with user ID
    - `super_admin_get_all_users` - Get all users with user ID

  3. Security
    - All functions verify that p_user_id has role = 'super_admin'
    - Functions use SECURITY DEFINER to bypass RLS
*/

-- Function to get global statistics (new version with user_id)
CREATE OR REPLACE FUNCTION super_admin_get_global_stats(
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_super_admin boolean;
  result jsonb;
BEGIN
  -- Check if user is super admin
  SELECT (role = 'super_admin')
  INTO v_is_super_admin
  FROM users
  WHERE id = p_user_id;
  
  IF NOT v_is_super_admin THEN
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

-- Function to reset user password (new version with user_id)
CREATE OR REPLACE FUNCTION super_admin_reset_user_password(
  p_user_id uuid,
  p_target_user_id uuid,
  p_new_temp_password text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_is_super_admin boolean;
  password_hash text;
BEGIN
  -- Check if user is super admin
  SELECT (role = 'super_admin')
  INTO v_is_super_admin
  FROM users
  WHERE id = p_user_id;
  
  IF NOT v_is_super_admin THEN
    RAISE EXCEPTION 'Access denied: super_admin role required';
  END IF;

  -- Hash the password using pgcrypto extension
  SELECT crypt(p_new_temp_password, gen_salt('bf')) INTO password_hash;

  -- Update user password
  UPDATE users
  SET 
    password_hash = super_admin_reset_user_password.password_hash,
    temporary_password = p_new_temp_password,
    must_change_password = true
  WHERE id = p_target_user_id;

  -- Also update in auth.users if exists
  UPDATE auth.users
  SET 
    encrypted_password = super_admin_reset_user_password.password_hash,
    updated_at = now()
  WHERE id = p_target_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'temporary_password', p_new_temp_password
  );
END;
$$;

-- Function to toggle school status (new version with user_id)
CREATE OR REPLACE FUNCTION super_admin_toggle_school_status(
  p_user_id uuid,
  p_school_id uuid,
  p_new_status boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_super_admin boolean;
BEGIN
  -- Check if user is super admin
  SELECT (role = 'super_admin')
  INTO v_is_super_admin
  FROM users
  WHERE id = p_user_id;
  
  IF NOT v_is_super_admin THEN
    RAISE EXCEPTION 'Access denied: super_admin role required';
  END IF;

  -- Update all users' status in the school
  IF p_new_status = false THEN
    UPDATE users
    SET is_active = false
    WHERE school_id = p_school_id;
  ELSE
    UPDATE users
    SET is_active = true
    WHERE school_id = p_school_id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'school_id', p_school_id,
    'status', p_new_status
  );
END;
$$;

-- Function to get all users (new version with user_id)
CREATE OR REPLACE FUNCTION super_admin_get_all_users(
  p_user_id uuid
)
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
SET search_path = public
AS $$
DECLARE
  v_is_super_admin boolean;
BEGIN
  -- Check if user is super admin
  SELECT (u.role = 'super_admin')
  INTO v_is_super_admin
  FROM users u
  WHERE u.id = p_user_id;
  
  IF NOT v_is_super_admin THEN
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