/*
  # Simplify subject appreciations RLS policies
  
  1. Changes
    - Simplify RLS policies to avoid recursion
    - Remove nested EXISTS queries that can cause issues
    - Keep security while making policies more permissive for teachers
  
  2. Security
    - Teachers can manage their own appreciations
    - Students and parents can view appreciations
    - Admin can view all appreciations
*/

DROP POLICY IF EXISTS "Teachers can view subject appreciations" ON subject_appreciations;
DROP POLICY IF EXISTS "Teachers can insert own subject appreciations" ON subject_appreciations;
DROP POLICY IF EXISTS "Teachers can update own subject appreciations" ON subject_appreciations;
DROP POLICY IF EXISTS "Teachers can delete own subject appreciations" ON subject_appreciations;
DROP POLICY IF EXISTS "Students and parents can view subject appreciations" ON subject_appreciations;

CREATE POLICY "Anyone authenticated can view subject appreciations"
  ON subject_appreciations
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Teachers can insert subject appreciations"
  ON subject_appreciations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY "Teachers can update subject appreciations"
  ON subject_appreciations
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = teacher_id)
  WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY "Teachers can delete subject appreciations"
  ON subject_appreciations
  FOR DELETE
  TO authenticated
  USING (auth.uid() = teacher_id);
