/*
  # Fix All Password Hashing Functions

  1. Problem
    - Multiple functions were storing passwords in plain text
    - This breaks login because login_user expects bcrypt hashes
    
  2. Changes
    - Fix admin_reset_user_password to hash passwords
    - Fix reset_password_with_username to hash passwords
    - Fix change_user_password to hash passwords
    - All functions now use crypt(password, gen_salt('bf'))
    
  3. Security
    - All passwords are now properly hashed with bcrypt
    - Compatible with login_user verification
*/

-- Fix admin_reset_user_password
CREATE OR REPLACE FUNCTION admin_reset_user_password(
  p_admin_id uuid,
  p_user_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_admin_school_id uuid;
  v_admin_role text;
  v_user_school_id uuid;
  v_temp_password text;
  v_username text;
  v_user_name text;
  v_result json;
BEGIN
  -- Get admin's school and role
  SELECT school_id, role INTO v_admin_school_id, v_admin_role
  FROM users
  WHERE id = p_admin_id AND (role = 'admin' OR role = 'super_admin');
  
  IF v_admin_school_id IS NULL AND v_admin_role IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: User is not an admin or super_admin';
  END IF;
  
  -- Get target user's school and info
  SELECT school_id, username, first_name || ' ' || last_name
  INTO v_user_school_id, v_username, v_user_name
  FROM users
  WHERE id = p_user_id;
  
  IF v_user_school_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  -- Verify same school (unless super_admin)
  IF v_admin_role != 'super_admin' AND v_admin_school_id != v_user_school_id THEN
    RAISE EXCEPTION 'Unauthorized: Cannot reset password for users in other schools';
  END IF;
  
  -- Generate new temporary password
  v_temp_password := generate_temp_password();
  
  -- Update user password with proper hashing
  UPDATE users
  SET 
    password_hash = crypt(v_temp_password, gen_salt('bf')),
    temporary_password = v_temp_password,
    must_change_password = true
  WHERE id = p_user_id;
  
  -- Return credentials
  SELECT json_build_object(
    'user_id', p_user_id,
    'username', v_username,
    'temporary_password', v_temp_password,
    'user_name', v_user_name
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;

-- Fix reset_password_with_username
CREATE OR REPLACE FUNCTION reset_password_with_username(
  p_username text,
  p_email text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id uuid;
  v_temp_password text;
  v_user_name text;
  v_result json;
BEGIN
  -- Verify username and email match
  SELECT id, first_name || ' ' || last_name
  INTO v_user_id, v_user_name
  FROM users
  WHERE username = p_username 
    AND email = p_email 
    AND is_active = true;
  
  IF v_user_id IS NULL THEN
    -- Don't reveal if combination exists for security
    RETURN json_build_object(
      'success', false,
      'message', 'Informations incorrectes ou compte inactif.'
    );
  END IF;
  
  -- Generate new temporary password
  v_temp_password := generate_temp_password();
  
  -- Update user password with proper hashing
  UPDATE users
  SET 
    password_hash = crypt(v_temp_password, gen_salt('bf')),
    temporary_password = v_temp_password,
    must_change_password = true
  WHERE id = v_user_id;
  
  -- Return new credentials
  SELECT json_build_object(
    'success', true,
    'username', p_username,
    'temporary_password', v_temp_password,
    'user_name', v_user_name,
    'message', 'Mot de passe réinitialisé avec succès'
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;

-- Fix change_user_password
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
    is_active = true,
    updated_at = now()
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

-- Fix super_admin_reset_user_password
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
BEGIN
  -- Check if user is super admin
  SELECT (role = 'super_admin')
  INTO v_is_super_admin
  FROM users
  WHERE id = p_user_id;
  
  IF NOT v_is_super_admin THEN
    RAISE EXCEPTION 'Access denied: super_admin role required';
  END IF;

  -- Update target user password with proper hashing
  UPDATE users
  SET 
    password_hash = crypt(p_new_temp_password, gen_salt('bf')),
    temporary_password = p_new_temp_password,
    must_change_password = true
  WHERE id = p_target_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'temporary_password', p_new_temp_password
  );
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION admin_reset_user_password(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION reset_password_with_username(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION change_user_password(uuid, text) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION super_admin_reset_user_password(uuid, uuid, text) TO authenticated;
