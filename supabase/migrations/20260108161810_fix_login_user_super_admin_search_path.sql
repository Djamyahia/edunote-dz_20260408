/*
  # Fix login_user function for super_admin with correct search_path

  1. Changes
    - Update search_path to include auth and extensions schemas
    - This allows access to crypt() function from pgcrypto extension
    
  2. Security
    - Maintains SECURITY DEFINER for controlled access
    - Only works for super_admin role
*/

-- Drop and recreate the function with correct search_path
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
  username text
) 
SECURITY DEFINER
SET search_path = public, auth, extensions
LANGUAGE plpgsql
AS $$
DECLARE
  v_user RECORD;
  v_password_hash text;
BEGIN
  -- Get user by username
  SELECT u.* INTO v_user
  FROM users u
  WHERE u.username = p_username;

  -- Check if user exists
  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- Verify user is super_admin (this function is only for super_admins)
  IF v_user.role != 'super_admin' THEN
    RETURN;
  END IF;

  -- Get password hash from auth.users
  SELECT au.encrypted_password INTO v_password_hash
  FROM auth.users au
  WHERE au.id = v_user.id;

  -- Verify password using crypt
  IF v_password_hash IS NULL OR 
     crypt(p_password, v_password_hash) != v_password_hash THEN
    RETURN;
  END IF;

  -- Return user data
  RETURN QUERY
  SELECT 
    v_user.id,
    v_user.email,
    v_user.full_name,
    v_user.role,
    v_user.school_id,
    v_user.username;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION login_user(text, text) TO anon, authenticated;
