/*
  # Create password recovery requests system

  1. New Tables
    - `password_recovery_requests`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references users)
      - `token` (text, unique recovery token)
      - `status` (text, 'pending'/'approved'/'rejected'/'expired')
      - `requested_at` (timestamptz)
      - `expires_at` (timestamptz)
      - `processed_by` (uuid, references users - the admin who processed it)
      - `processed_at` (timestamptz)
      - `notes` (text)

  2. Security
    - Enable RLS on password_recovery_requests table
    - Users can insert their own requests
    - Users can view their own requests
    - Admins and super_admins can view and update all requests for their school
*/

CREATE TABLE IF NOT EXISTS password_recovery_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'expired')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  processed_by UUID REFERENCES users(id),
  processed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE password_recovery_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own recovery requests"
  ON password_recovery_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own recovery requests"
  ON password_recovery_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all recovery requests in their school"
  ON password_recovery_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u1, users u2
      WHERE u1.id = auth.uid()
      AND u2.id = password_recovery_requests.user_id
      AND u1.school_id = u2.school_id
      AND u1.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can update recovery requests in their school"
  ON password_recovery_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u1, users u2
      WHERE u1.id = auth.uid()
      AND u2.id = password_recovery_requests.user_id
      AND u1.school_id = u2.school_id
      AND u1.role IN ('admin', 'super_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users u1, users u2
      WHERE u1.id = auth.uid()
      AND u2.id = password_recovery_requests.user_id
      AND u1.school_id = u2.school_id
      AND u1.role IN ('admin', 'super_admin')
    )
  );

-- Function to create a password recovery request
CREATE OR REPLACE FUNCTION request_password_recovery()
RETURNS TABLE(id UUID, token TEXT, status TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recovery_token TEXT;
  recovery_id UUID;
  recovery_status TEXT;
BEGIN
  -- Generate a secure random token
  recovery_token := encode(gen_random_bytes(32), 'hex');
  
  -- Create the recovery request
  INSERT INTO password_recovery_requests (user_id, token)
  VALUES (auth.uid(), recovery_token)
  RETURNING password_recovery_requests.id, password_recovery_requests.status
  INTO recovery_id, recovery_status;
  
  RETURN QUERY SELECT recovery_id, recovery_token, recovery_status;
END;
$$;

-- Function to process a password recovery request (admin only)
CREATE OR REPLACE FUNCTION process_password_recovery(
  p_request_id UUID,
  p_new_status TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_role TEXT;
  request_user_school UUID;
  admin_school UUID;
BEGIN
  -- Get admin role and school
  SELECT role, school_id INTO admin_role, admin_school
  FROM users
  WHERE id = auth.uid();
  
  -- Check if user is admin or super_admin
  IF admin_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Only admins can process password recovery requests';
  END IF;
  
  -- Get the school of the user who made the request
  SELECT u.school_id INTO request_user_school
  FROM password_recovery_requests prr
  JOIN users u ON u.id = prr.user_id
  WHERE prr.id = p_request_id;
  
  -- Check if admin is from the same school (unless super_admin)
  IF admin_role != 'super_admin' AND admin_school != request_user_school THEN
    RAISE EXCEPTION 'You can only process requests from your school';
  END IF;
  
  -- Update the request
  UPDATE password_recovery_requests
  SET 
    status = p_new_status,
    processed_by = auth.uid(),
    processed_at = NOW(),
    notes = COALESCE(p_notes, notes)
  WHERE id = p_request_id;
  
  RETURN TRUE;
END;
$$;
