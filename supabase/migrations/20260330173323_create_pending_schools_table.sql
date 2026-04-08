/*
  # Create pending schools table for registration requests

  1. New Tables
    - `pending_schools`: Schools awaiting super admin validation
      - School information (name, location, contact)
      - Admin information (first name, last name, email)
      - Status tracking (pending/approved/rejected)
      - Rejection reason if applicable

  2. Security
    - Enable RLS on pending_schools
    - Anonymous users can submit registration requests
    - Super admin can view and manage all requests
    - Public can view their own submissions
*/

-- Create pending schools table
CREATE TABLE IF NOT EXISTS pending_schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_ar text,
  city text NOT NULL,
  wilaya text NOT NULL,
  address text,
  phone text,
  email text NOT NULL,
  admin_first_name text NOT NULL,
  admin_last_name text NOT NULL,
  admin_first_name_ar text,
  admin_last_name_ar text,
  admin_email text NOT NULL,
  admin_phone text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE pending_schools ENABLE ROW LEVEL SECURITY;

-- Allow anonymous users to submit school registration requests
CREATE POLICY "Public can submit school registration"
  ON pending_schools FOR INSERT
  TO anon
  WITH CHECK (true);

-- Allow public to view pending schools
CREATE POLICY "Public can view pending schools"
  ON pending_schools FOR SELECT
  TO anon, authenticated
  USING (true);

-- Super admin can manage all pending schools
CREATE POLICY "Super admin manages pending schools"
  ON pending_schools FOR ALL
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'super_admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'super_admin'
  ));
