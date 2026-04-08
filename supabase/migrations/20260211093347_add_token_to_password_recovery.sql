/*
  # Add token-based password recovery system

  1. Changes
    - Add token field to password_recovery_requests
    - Add token_expires_at field
    - Add used_at field to track when token was used
    - Create index on token for fast lookups
    
  2. Security
    - Tokens expire after 1 hour
    - Tokens can only be used once
*/

-- Add token fields if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'password_recovery_requests' AND column_name = 'token'
  ) THEN
    ALTER TABLE password_recovery_requests ADD COLUMN token text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'password_recovery_requests' AND column_name = 'token_expires_at'
  ) THEN
    ALTER TABLE password_recovery_requests ADD COLUMN token_expires_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'password_recovery_requests' AND column_name = 'used_at'
  ) THEN
    ALTER TABLE password_recovery_requests ADD COLUMN used_at timestamptz;
  END IF;
END $$;

-- Create index on token for fast lookups
CREATE INDEX IF NOT EXISTS idx_password_recovery_token ON password_recovery_requests(token) WHERE token IS NOT NULL;

-- Function to create password reset token
CREATE OR REPLACE FUNCTION public.create_password_reset_token(
  p_email text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

  -- Generate secure token
  v_token := encode(gen_random_bytes(32), 'hex');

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

-- Function to verify and use reset token
CREATE OR REPLACE FUNCTION public.verify_password_reset_token(
  p_token text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request RECORD;
BEGIN
  -- Find the reset request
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

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_request.user_id,
    'email', v_request.email,
    'request_id', v_request.id
  );
END;
$$;

-- Function to reset password with token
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

  -- Update password in public.users
  UPDATE public.users
  SET 
    password_hash = v_bcrypt_hash,
    temporary_password = NULL,
    must_change_password = false,
    updated_at = NOW()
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

-- Function to get username by email
CREATE OR REPLACE FUNCTION public.get_username_by_email(
  p_email text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user RECORD;
BEGIN
  -- Find user by email
  SELECT username, first_name, last_name, email INTO v_user
  FROM users
  WHERE LOWER(email) = LOWER(TRIM(p_email)) AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    -- Don't reveal if user exists for security
    RETURN jsonb_build_object(
      'success', true,
      'message', 'If an account exists with this email, you will receive your username.'
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'username', v_user.username,
    'first_name', v_user.first_name,
    'last_name', v_user.last_name,
    'email', v_user.email,
    'message', 'Username found'
  );
END;
$$;