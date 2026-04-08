/*
  # Fix password reset token generation

  1. Changes
    - Update create_password_reset_token to use extensions.gen_random_bytes
    - Ensure proper schema path is set
*/

CREATE OR REPLACE FUNCTION public.create_password_reset_token(
  p_email text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id uuid;
  v_school_id uuid;
  v_token text;
  v_request_id uuid;
BEGIN
  -- Find user by email
  SELECT id, school_id INTO v_user_id, v_school_id
  FROM users
  WHERE LOWER(email) = LOWER(TRIM(p_email)) AND is_active = true
  LIMIT 1;

  IF v_user_id IS NULL THEN
    -- Don't reveal if user exists for security
    RETURN jsonb_build_object(
      'success', true,
      'message', 'If an account exists with this email, you will receive a password reset link.'
    );
  END IF;

  -- Generate secure token using extensions.gen_random_bytes
  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  -- Invalidate any previous tokens for this user
  UPDATE password_recovery_requests
  SET status = 'expired'
  WHERE user_id = v_user_id 
    AND recovery_type = 'password'
    AND status = 'pending';

  -- Create new recovery request
  INSERT INTO password_recovery_requests (
    email,
    recovery_type,
    school_id,
    user_id,
    status,
    token,
    token_expires_at
  ) VALUES (
    p_email,
    'password',
    v_school_id,
    v_user_id,
    'pending',
    v_token,
    NOW() + INTERVAL '1 hour'
  )
  RETURNING id INTO v_request_id;

  RETURN jsonb_build_object(
    'success', true,
    'token', v_token,
    'user_id', v_user_id,
    'request_id', v_request_id,
    'message', 'Password reset token created'
  );
END;
$$;