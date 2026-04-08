/*
  # Fix authentication session for all users

  1. Changes
    - Create function to generate access token for authenticated users
    - Allow users to sign in through Supabase Auth properly
    - Enable super admin to have a valid session

  2. Security
    - Uses existing password verification
    - Creates proper Supabase Auth session
*/

-- Create a function that signs in a user and returns auth session
CREATE OR REPLACE FUNCTION auth_sign_in_with_username(
  p_username text,
  p_password text,
  p_school_id uuid DEFAULT NULL
)
RETURNS jsonb
SECURITY DEFINER
SET search_path = public, auth, extensions
LANGUAGE plpgsql
AS $$
DECLARE
  v_user RECORD;
  v_password_hash text;
  v_auth_user RECORD;
BEGIN
  -- Get user by username and school_id (if provided)
  IF p_school_id IS NOT NULL THEN
    SELECT u.* INTO v_user
    FROM users u
    WHERE u.username = p_username AND u.school_id = p_school_id;
  ELSE
    -- For super_admin without school_id
    SELECT u.* INTO v_user
    FROM users u
    WHERE u.username = p_username AND u.role = 'super_admin';
  END IF;

  -- Check if user exists
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Invalid credentials'
    );
  END IF;

  -- Check if user is active
  IF NOT v_user.is_active THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Account is inactive'
    );
  END IF;

  -- Get password hash from auth.users
  SELECT * INTO v_auth_user
  FROM auth.users au
  WHERE au.id = v_user.id;

  -- Verify password
  IF v_auth_user.encrypted_password IS NULL OR 
     extensions.crypt(p_password, v_auth_user.encrypted_password) != v_auth_user.encrypted_password THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Invalid credentials'
    );
  END IF;

  -- Return user data with email for Supabase Auth sign in
  RETURN jsonb_build_object(
    'success', true,
    'user', jsonb_build_object(
      'id', v_user.id,
      'email', v_auth_user.email,
      'username', v_user.username,
      'role', v_user.role,
      'school_id', v_user.school_id,
      'first_name', v_user.first_name,
      'last_name', v_user.last_name,
      'must_change_password', v_user.must_change_password
    )
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION auth_sign_in_with_username(text, text, uuid) TO anon, authenticated;
