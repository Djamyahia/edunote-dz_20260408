/*
  # Fix super admin login password verification

  1. Changes
    - Fix password comparison to use bcrypt properly
    - Was comparing raw password to hash, now uses crypt() function
*/

CREATE OR REPLACE FUNCTION public.login_user(p_username text, p_password text)
RETURNS TABLE(id uuid, email text, full_name text, role text, school_id uuid, username text, must_change_password boolean, temporary_password text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  v_user RECORD;
BEGIN
  -- Get user by username with proper bcrypt password verification
  SELECT u.* INTO v_user
  FROM users u
  WHERE u.username = p_username
    AND u.password_hash = crypt(p_password, u.password_hash)
    AND u.role = 'super_admin'
    AND u.is_active = true;

  -- Check if user exists
  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- Update last login
  UPDATE users u
  SET last_login = now()
  WHERE u.id = v_user.id;

  -- Return user data
  RETURN QUERY
  SELECT 
    v_user.id,
    v_user.email,
    (v_user.first_name || ' ' || v_user.last_name) as full_name,
    v_user.role,
    v_user.school_id,
    v_user.username,
    v_user.must_change_password,
    v_user.temporary_password;
END;
$$;