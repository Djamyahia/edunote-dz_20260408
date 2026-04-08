/*
  # Improve password recovery security

  1. Changes
    - Create password_recovery_requests table
    - Store recovery requests for admin approval
    - Remove direct username/password reveal
    
  2. Security
    - Admins must approve recovery requests
    - No direct credential exposure
    - Track recovery attempts
*/

-- Create password recovery requests table
CREATE TABLE IF NOT EXISTS password_recovery_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  requested_at timestamptz DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid REFERENCES users(id),
  school_id uuid REFERENCES schools(id),
  user_id uuid REFERENCES users(id),
  recovery_type text NOT NULL,
  CHECK (status IN ('pending', 'approved', 'rejected')),
  CHECK (recovery_type IN ('username', 'password'))
);

-- Enable RLS
ALTER TABLE password_recovery_requests ENABLE ROW LEVEL SECURITY;

-- Admins can view all recovery requests for their school
CREATE POLICY "Admins can view recovery requests for their school"
  ON password_recovery_requests
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = password_recovery_requests.school_id
      AND users.role IN ('admin', 'super_admin')
    )
  );

-- Admins can update recovery requests for their school
CREATE POLICY "Admins can update recovery requests for their school"
  ON password_recovery_requests
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = password_recovery_requests.school_id
      AND users.role IN ('admin', 'super_admin')
    )
  );

-- Anyone can create recovery requests
CREATE POLICY "Anyone can create recovery requests"
  ON password_recovery_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Create improved recovery function that creates a request instead of revealing data
CREATE OR REPLACE FUNCTION request_account_recovery(
  p_email text,
  p_recovery_type text
)
RETURNS jsonb
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_user RECORD;
  v_request_id uuid;
BEGIN
  -- Find user by email
  SELECT * INTO v_user
  FROM users
  WHERE email = p_email AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    -- Don't reveal if user exists or not for security
    RETURN jsonb_build_object(
      'success', true,
      'message', 'Si un compte existe avec cet email, votre demande a été enregistrée. Contactez votre administrateur.'
    );
  END IF;

  -- Create recovery request
  INSERT INTO password_recovery_requests (
    email,
    recovery_type,
    school_id,
    user_id,
    status
  ) VALUES (
    p_email,
    p_recovery_type,
    v_user.school_id,
    v_user.id,
    'pending'
  )
  RETURNING id INTO v_request_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Votre demande a été enregistrée. Contactez votre administrateur.',
    'request_id', v_request_id
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION request_account_recovery(text, text) TO anon, authenticated;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_password_recovery_requests_school_status
  ON password_recovery_requests(school_id, status);

CREATE INDEX IF NOT EXISTS idx_password_recovery_requests_email
  ON password_recovery_requests(email);
