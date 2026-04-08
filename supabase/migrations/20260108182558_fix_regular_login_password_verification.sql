/*
  # Fix Regular Login Password Verification

  1. Changes
    - Fix login_user(text, text, uuid) function to properly verify passwords using crypt()
    - Compare hashed password instead of plain text comparison
    
  2. Security
    - Uses pgcrypto extension to verify passwords securely
    - Maintains SECURITY DEFINER for controlled access
    - Only returns data for active users in the specified school
*/

-- Drop and recreate the function with proper password verification
DROP FUNCTION IF EXISTS login_user(text, text, uuid);

CREATE OR REPLACE FUNCTION login_user(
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
  v_user_id uuid;
BEGIN
  -- Try to find user by username first, then by email, with proper password verification
  SELECT 
    u.id,
    json_build_object(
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
      'last_login', u.last_login,
      'temporary_password', u.temporary_password
    )
  INTO v_user_id, v_user
  FROM users u
  WHERE (u.username = p_username OR u.email = p_username)
    AND u.school_id = p_school_id
    AND u.password_hash = crypt(p_password, u.password_hash)
    AND u.is_active = true;
  
  -- Update last login if user found
  IF v_user IS NOT NULL THEN
    UPDATE users
    SET last_login = now()
    WHERE id = v_user_id;
  END IF;
  
  RETURN v_user;
END;
$$;

-- Grant execute permission to anon and authenticated users
GRANT EXECUTE ON FUNCTION login_user(text, text, uuid) TO anon, authenticated;