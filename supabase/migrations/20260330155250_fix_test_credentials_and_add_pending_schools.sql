/*
  # Fix test credentials and add school validation system

  1. New Tables
    - `pending_schools`: Schools awaiting super admin validation
      - All school registration information
      - Admin contact details
      - Status tracking (pending/approved/rejected)

  2. Changes
    - Update test user passwords to use proper bcrypt hashes
    - Ensures all example credentials work correctly

  3. Security
    - Enable RLS on pending_schools
    - Super admin can manage pending schools
    - Public can view count of pending schools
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
  email text NOT NULL UNIQUE,
  admin_first_name text NOT NULL,
  admin_last_name text NOT NULL,
  admin_email text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE pending_schools ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view pending schools"
  ON pending_schools FOR SELECT
  TO public
  USING (status = 'pending');

CREATE POLICY "Super admin manages pending schools"
  ON pending_schools FOR ALL
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'super_admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'super_admin'
  ));

-- Fix test credentials: Update passwords to proper bcrypt hashes
-- The password for each account is the same as the username
UPDATE users SET password_hash = crypt('ADMIN001', gen_salt('bf')) WHERE username = 'ADMIN001';
UPDATE users SET password_hash = crypt('PROF001', gen_salt('bf')) WHERE username = 'PROF001';
UPDATE users SET password_hash = crypt('PROF002', gen_salt('bf')) WHERE username = 'PROF002';
UPDATE users SET password_hash = crypt('PROF003', gen_salt('bf')) WHERE username = 'PROF003';
UPDATE users SET password_hash = crypt('ELEVE001', gen_salt('bf')) WHERE username = 'ELEVE001';
UPDATE users SET password_hash = crypt('ELEVE002', gen_salt('bf')) WHERE username = 'ELEVE002';
UPDATE users SET password_hash = crypt('ELEVE003', gen_salt('bf')) WHERE username = 'ELEVE003';
UPDATE users SET password_hash = crypt('ELEVE004', gen_salt('bf')) WHERE username = 'ELEVE004';
UPDATE users SET password_hash = crypt('ELEVE005', gen_salt('bf')) WHERE username = 'ELEVE005';
UPDATE users SET password_hash = crypt('ELEVE006', gen_salt('bf')) WHERE username = 'ELEVE006';
UPDATE users SET password_hash = crypt('ELEVE007', gen_salt('bf')) WHERE username = 'ELEVE007';
UPDATE users SET password_hash = crypt('ELEVE008', gen_salt('bf')) WHERE username = 'ELEVE008';
UPDATE users SET password_hash = crypt('PARENT001', gen_salt('bf')) WHERE username = 'PARENT001';
UPDATE users SET password_hash = crypt('PARENT002', gen_salt('bf')) WHERE username = 'PARENT002';
UPDATE users SET password_hash = crypt('PARENT003', gen_salt('bf')) WHERE username = 'PARENT003';
UPDATE users SET password_hash = crypt('PARENT004', gen_salt('bf')) WHERE username = 'PARENT004';
UPDATE users SET password_hash = crypt('PARENT005', gen_salt('bf')) WHERE username = 'PARENT005';
