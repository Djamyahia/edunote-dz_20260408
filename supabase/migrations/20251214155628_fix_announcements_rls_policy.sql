/*
  # Fix Announcements RLS Policy

  1. Changes
    - Drop existing policy
    - Create new policy with correct WITH CHECK clause for INSERT
*/

-- Drop existing policy
DROP POLICY IF EXISTS "Admins can manage announcements" ON announcements;

-- Create new policies
CREATE POLICY "Admins can view announcements in their school"
  ON announcements FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = announcements.school_id
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can insert announcements in their school"
  ON announcements FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.school_id = announcements.school_id
      AND announcements.author_id = auth.uid()
    )
  );

CREATE POLICY "Admins can update their school announcements"
  ON announcements FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = announcements.school_id
      AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = announcements.school_id
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete their school announcements"
  ON announcements FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = announcements.school_id
      AND users.role = 'admin'
    )
  );
