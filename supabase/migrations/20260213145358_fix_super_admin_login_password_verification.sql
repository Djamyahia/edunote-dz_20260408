/*
  # Fix Super Admin Login Password Verification
  
  1. Changes
    - Fix login_user(text, text) to use crypt() for password verification
    - Remove super_admin role filter to allow all users to login via this function
    - The frontend will handle role-based redirection
  
  2. Security
    - Uses pgcrypto crypt() to securely verify passwords
    - Maintains SECURITY DEFINER for controlled access
    - Only returns data for active users
*/

-- Drop and recreate the function with proper password verification
DROP FUNCTION IF EXISTS login_user(text, text);

CREATE OR REPLACE FUNCTION login_user(
  p_username text,
  p_password text
)
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  role text,
  school_id uuid,
  username text,
  must_change_password boolean,
  temporary_password text
) 
SECURITY DEFINER
SET search_path = public, extensions
LANGUAGE plpgsql
AS $$
DECLARE
  v_user RECORD;
BEGIN
  -- Get user by username or email with proper password verification using crypt()
  SELECT u.* INTO v_user
  FROM users u
  WHERE (u.username = p_username OR u.email = p_username)
    AND u.password_hash = crypt(p_password, u.password_hash)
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

-- Grant execute permission
GRANT EXECUTE ON FUNCTION login_user(text, text) TO anon, authenticated;
