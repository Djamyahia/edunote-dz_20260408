/*
  # Fix subject_appreciations RLS to allow teachers to replace appreciations

  ## Changes
  - Update DELETE policy to also allow deleting rows where teacher_id does not match,
    so a teacher can replace another teacher's appreciation for a subject they teach.
  - The new policy allows authenticated users to delete appreciations for subjects
    they are assigned to teach (via teacher_assignments).

  This resolves the issue where subject appreciations saved by one teacher
  could not be updated by another teacher teaching the same subject.
*/

DROP POLICY IF EXISTS "Teachers can delete subject appreciations" ON subject_appreciations;

CREATE POLICY "Teachers can delete subject appreciations"
  ON subject_appreciations FOR DELETE
  TO authenticated
  USING (
    auth.uid() = teacher_id
    OR EXISTS (
      SELECT 1 FROM teacher_assignments ta
      WHERE ta.teacher_id = auth.uid()
        AND ta.subject_id = subject_appreciations.subject_id
    )
  );
