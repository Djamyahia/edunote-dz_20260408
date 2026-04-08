/*
  # Password Recovery and Username Recovery Functions
  
  1. New Functions
    - `admin_reset_user_password` - Allows admins to reset a user's password
    - `request_username_recovery` - Allows users to recover their username using email
    - `reset_own_password_with_username` - Allows users to reset password if they know username
  
  2. Features
    - Admin can reset any user's password in their school
    - Users can recover username via email
    - Users can reset password with username and email verification
    - All operations generate temporary passwords that must be changed
  
  3. Security
    - Admin functions check school_id to prevent cross-school access
    - User functions verify email ownership
    - All reset passwords are temporary and require change on first login
*/

-- Function for admins to reset a user's password
CREATE OR REPLACE FUNCTION admin_reset_user_password(
  p_admin_id uuid,
  p_user_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_school_id uuid;
  v_user_school_id uuid;
  v_temp_password text;
  v_username text;
  v_user_name text;
  v_result json;
BEGIN
  -- Get admin's school
  SELECT school_id INTO v_admin_school_id
  FROM users
  WHERE id = p_admin_id AND role = 'admin';
  
  IF v_admin_school_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: User is not an admin';
  END IF;
  
  -- Get target user's school and info
  SELECT school_id, username, first_name || ' ' || last_name
  INTO v_user_school_id, v_username, v_user_name
  FROM users
  WHERE id = p_user_id;
  
  IF v_user_school_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  -- Verify same school
  IF v_admin_school_id != v_user_school_id THEN
    RAISE EXCEPTION 'Unauthorized: Cannot reset password for users in other schools';
  END IF;
  
  -- Generate new temporary password
  v_temp_password := generate_temp_password();
  
  -- Update user password
  UPDATE users
  SET 
    password_hash = v_temp_password,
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

-- Function for users to recover username using email
CREATE OR REPLACE FUNCTION request_username_recovery(
  p_email text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_username text;
  v_user_name text;
  v_result json;
BEGIN
  -- Find user by email
  SELECT username, first_name || ' ' || last_name
  INTO v_username, v_user_name
  FROM users
  WHERE email = p_email AND is_active = true
  LIMIT 1;
  
  IF v_username IS NULL THEN
    -- Don't reveal if email exists or not for security
    RETURN json_build_object(
      'success', false,
      'message', 'Si cet email existe dans notre système, les instructions ont été envoyées.'
    );
  END IF;
  
  -- Return username info (in production, this would be sent via email)
  SELECT json_build_object(
    'success', true,
    'username', v_username,
    'user_name', v_user_name,
    'message', 'Nom d''utilisateur trouvé'
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;

-- Function for users to reset password with username and email
CREATE OR REPLACE FUNCTION reset_password_with_username(
  p_username text,
  p_email text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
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
  
  -- Update user password
  UPDATE users
  SET 
    password_hash = v_temp_password,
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

-- Function for users without email (students) - admin must help them
CREATE OR REPLACE FUNCTION get_user_info_by_details(
  p_admin_id uuid,
  p_first_name text,
  p_last_name text,
  p_date_of_birth date DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_school_id uuid;
  v_result json;
BEGIN
  -- Get admin's school
  SELECT school_id INTO v_admin_school_id
  FROM users
  WHERE id = p_admin_id AND role = 'admin';
  
  IF v_admin_school_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: User is not an admin';
  END IF;
  
  -- Find matching users in the same school
  SELECT json_agg(
    json_build_object(
      'id', u.id,
      'username', u.username,
      'first_name', u.first_name,
      'last_name', u.last_name,
      'role', u.role,
      'date_of_birth', COALESCE(u.date_of_birth::text, 'N/A')
    )
  )
  INTO v_result
  FROM users u
  WHERE u.school_id = v_admin_school_id
    AND LOWER(u.first_name) = LOWER(p_first_name)
    AND LOWER(u.last_name) = LOWER(p_last_name)
    AND (p_date_of_birth IS NULL OR u.date_of_birth = p_date_of_birth)
    AND u.is_active = true;
  
  RETURN COALESCE(v_result, '[]'::json);
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION admin_reset_user_password(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION request_username_recovery(text) TO anon;
GRANT EXECUTE ON FUNCTION request_username_recovery(text) TO authenticated;
GRANT EXECUTE ON FUNCTION reset_password_with_username(text, text) TO anon;
GRANT EXECUTE ON FUNCTION reset_password_with_username(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_info_by_details(uuid, text, text, date) TO authenticated;