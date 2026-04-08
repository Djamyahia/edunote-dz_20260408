/*
  # Update login function to accept username or email
  
  1. Changes
    - Modify login_user function to accept both username and email
    - Check username field first, then fallback to email if not found
    - Maintain backward compatibility with existing login system
  
  2. Security
    - Keep SECURITY DEFINER to bypass RLS
    - Validate credentials before returning user data
    - Update last login timestamp
*/

CREATE OR REPLACE FUNCTION login_user(
  p_username text,
  p_password text,
  p_school_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user json;
BEGIN
  -- Try to find user by username first, then by email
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
    'last_login', u.last_login,
    'temporary_password', u.temporary_password
  ) INTO v_user
  FROM users u
  WHERE (u.username = p_username OR u.email = p_username)
    AND u.school_id = p_school_id
    AND u.password_hash = p_password
    AND u.is_active = true;
  
  -- Update last login if user found
  IF v_user IS NOT NULL THEN
    UPDATE users
    SET last_login = now()
    WHERE (username = p_username OR email = p_username) 
    AND school_id = p_school_id;
  END IF;
  
  RETURN v_user;
END;
$$;

-- Grant execute permission to anon and authenticated users
GRANT EXECUTE ON FUNCTION login_user(text, text, uuid) TO anon;
GRANT EXECUTE ON FUNCTION login_user(text, text, uuid) TO authenticated;