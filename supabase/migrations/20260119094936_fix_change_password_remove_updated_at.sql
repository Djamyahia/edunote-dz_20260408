/*
  # Fix change_user_password - Remove updated_at reference

  1. Problem
    - Function references updated_at column which doesn't exist
    
  2. Changes
    - Remove updated_at from the UPDATE statement
    
  3. Result
    - Function works correctly for password changes
*/

CREATE OR REPLACE FUNCTION change_user_password(
  p_user_id uuid,
  p_new_password text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_updated_user json;
BEGIN
  -- Update password with proper hashing, clear temporary password
  UPDATE users
  SET 
    password_hash = crypt(p_new_password, gen_salt('bf')),
    temporary_password = NULL,
    must_change_password = false,
    is_active = true
  WHERE id = p_user_id
  RETURNING json_build_object(
    'id', id,
    'school_id', school_id,
    'username', username,
    'email', email,
    'phone', phone,
    'role', role,
    'first_name', first_name,
    'last_name', last_name,
    'first_name_ar', first_name_ar,
    'last_name_ar', last_name_ar,
    'is_active', is_active,
    'must_change_password', must_change_password,
    'avatar_url', avatar_url,
    'created_at', created_at,
    'last_login', last_login
  ) INTO v_updated_user;
  
  RETURN v_updated_user;
END;
$$;
