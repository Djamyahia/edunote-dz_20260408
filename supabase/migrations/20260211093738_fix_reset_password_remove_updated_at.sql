/*
  # Fix reset_password_with_token function

  1. Changes
    - Remove updated_at field from public.users update (column doesn't exist)
*/

CREATE OR REPLACE FUNCTION public.reset_password_with_token(
  p_token text,
  p_new_password text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_request RECORD;
  v_bcrypt_hash text;
BEGIN
  -- Find and validate the reset request
  SELECT * INTO v_request
  FROM password_recovery_requests
  WHERE token = p_token
    AND recovery_type = 'password'
    AND status = 'pending'
    AND used_at IS NULL
    AND token_expires_at > NOW()
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Invalid or expired reset token'
    );
  END IF;

  -- Hash the new password
  v_bcrypt_hash := crypt(p_new_password, gen_salt('bf'));

  -- Update password in auth.users
  UPDATE auth.users
  SET 
    encrypted_password = v_bcrypt_hash,
    updated_at = NOW()
  WHERE id = v_request.user_id;

  -- Update password in public.users (no updated_at column)
  UPDATE public.users
  SET 
    password_hash = v_bcrypt_hash,
    temporary_password = NULL,
    must_change_password = false
  WHERE id = v_request.user_id;

  -- Mark token as used
  UPDATE password_recovery_requests
  SET 
    status = 'completed',
    used_at = NOW(),
    resolved_at = NOW()
  WHERE id = v_request.id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Password reset successfully'
  );
END;
$$;