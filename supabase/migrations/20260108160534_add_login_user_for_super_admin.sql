/*
  # Add login function for super_admin without school_id

  1. Changes
    - Create overloaded version of login_user function
    - Accepts only username and password (no school_id)
    - Returns user data for super_admin role
    
  2. Security
    - Only works for super_admin role
    - Uses same password verification as original function
*/

-- Create overloaded login_user function for super_admin (without school_id)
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
SET search_path = public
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
