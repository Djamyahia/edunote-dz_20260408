/*
  # Fix Announcements Insert Policy

  1. Changes
    - Drop existing INSERT policy that was incorrectly written
    - Create new simplified INSERT policy
    - The policy checks that user is admin and school_id matches
*/

-- Drop existing insert policy
DROP POLICY IF EXISTS "Admins can insert announcements in their school" ON announcements;

-- Create simplified insert policy
CREATE POLICY "Admins can insert announcements in their school"
  ON announcements FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.school_id = announcements.school_id
    )
  );
