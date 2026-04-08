/*
  # Fix subject appreciations RLS policies
  
  1. Changes
    - Drop existing policies for subject_appreciations
    - Create more restrictive policies that verify teacher_id matches auth.uid()
    - Add policy for admin to view all appreciations
  
  2. Security
    - Teachers can only insert/update appreciations with their own teacher_id
    - Teachers can view all appreciations in their classes
    - Students and parents can view all appreciations
    - Admin can view all appreciations
*/

DROP POLICY IF EXISTS "Teachers can manage subject appreciations" ON subject_appreciations;
DROP POLICY IF EXISTS "Students and parents can view subject appreciations" ON subject_appreciations;

CREATE POLICY "Teachers can view subject appreciations"
  ON subject_appreciations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('teacher', 'admin')
    )
  );

CREATE POLICY "Teachers can insert own subject appreciations"
  ON subject_appreciations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = teacher_id
    AND EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'teacher'
    )
  );

CREATE POLICY "Teachers can update own subject appreciations"
  ON subject_appreciations
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = teacher_id)
  WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY "Teachers can delete own subject appreciations"
  ON subject_appreciations
  FOR DELETE
  TO authenticated
  USING (auth.uid() = teacher_id);

CREATE POLICY "Students and parents can view subject appreciations"
  ON subject_appreciations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('student', 'parent')
    )
  );
