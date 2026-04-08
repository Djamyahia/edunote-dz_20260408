/*
  # Recreate user with credentials function
  
  1. Function
    - Drop and recreate create_user_with_credentials function
    - Ensures it uses the updated users table schema with gender and date_of_birth
*/

DROP FUNCTION IF EXISTS create_user_with_credentials(uuid, text, text, text, text, text, text, date, text, text, text);

CREATE OR REPLACE FUNCTION create_user_with_credentials(
  p_school_id uuid,
  p_first_name text,
  p_last_name text,
  p_first_name_ar text,
  p_last_name_ar text,
  p_role text,
  p_gender text,
  p_date_of_birth date DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_email text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_username text;
  v_temp_password text;
  v_user_id uuid;
  v_result json;
BEGIN
  -- Generate username
  v_username := generate_username(p_first_name, p_last_name, p_school_id);
  
  -- Generate temporary password
  v_temp_password := generate_temp_password();
  
  -- Create user
  INSERT INTO users (
    school_id,
    first_name,
    last_name,
    first_name_ar,
    last_name_ar,
    role,
    gender,
    date_of_birth,
    phone,
    address,
    email,
    username,
    password_hash,
    temporary_password,
    must_change_password,
    is_active,
    email_required
  ) VALUES (
    p_school_id,
    p_first_name,
    p_last_name,
    p_first_name_ar,
    p_last_name_ar,
    p_role,
    p_gender,
    p_date_of_birth,
    p_phone,
    p_address,
    p_email,
    v_username,
    v_temp_password,
    v_temp_password,
    true,
    true,
    CASE WHEN p_role = 'student' THEN false ELSE p_email IS NOT NULL END
  )
  RETURNING id INTO v_user_id;
  
  -- Return user data with credentials
  SELECT json_build_object(
    'id', v_user_id,
    'username', v_username,
    'temporary_password', v_temp_password,
    'first_name', p_first_name,
    'last_name', p_last_name,
    'role', p_role,
    'email', p_email
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION create_user_with_credentials(uuid, text, text, text, text, text, text, date, text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_user_with_credentials(uuid, text, text, text, text, text, text, date, text, text, text) TO authenticated;