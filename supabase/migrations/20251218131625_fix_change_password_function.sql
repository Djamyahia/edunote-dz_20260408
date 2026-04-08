/*
  # Fix password change function
  
  1. Changes
    - Remove reference to non-existent updated_at column
    - Keep all other functionality intact
  
  2. Security
    - Maintains SECURITY DEFINER for RLS bypass
    - Clears temporary password after activation
*/

CREATE OR REPLACE FUNCTION change_user_password(
  p_user_id uuid,
  p_new_password text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_updated_user json;
BEGIN
  UPDATE users
  SET 
    password_hash = p_new_password,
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

GRANT EXECUTE ON FUNCTION change_user_password(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION change_user_password(uuid, text) TO anon;
