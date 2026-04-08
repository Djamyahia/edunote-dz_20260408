/*
  # Fix Student Class ID Update During Year Duplication
  
  1. Problem
    - When duplicating school year data, students' class_id was not being updated correctly
    - Students remained affiliated with classes from the old year
    - This caused schedules, absences, and other class-based data to not display
    
  2. Changes
    - Fix the duplicate_student_enrollments_to_new_year function
    - Simplify the UPDATE logic to directly use the new class_id from class_enrollments
    - Remove incorrect JOIN logic that was causing the update to fail
    
  3. Impact
    - Students will now be properly assigned to their new classes when duplicating a year
    - Schedules, absences, and all class-based features will work correctly
*/

-- Recreate the function with corrected UPDATE logic
CREATE OR REPLACE FUNCTION duplicate_student_enrollments_to_new_year(
  source_year_id uuid,
  target_year_id uuid,
  p_school_id uuid
)
RETURNS integer AS $$
DECLARE
  enrollment_count integer;
BEGIN
  -- Create a temporary mapping of old class IDs to new class IDs
  CREATE TEMP TABLE IF NOT EXISTS class_mapping (
    old_id uuid,
    new_id uuid
  ) ON COMMIT DROP;

  DELETE FROM class_mapping;

  INSERT INTO class_mapping (old_id, new_id)
  SELECT
    old_c.id,
    new_c.id
  FROM classes old_c
  JOIN classes new_c ON old_c.name = new_c.name AND old_c.school_id = new_c.school_id
  WHERE old_c.school_year_id = source_year_id
    AND new_c.school_year_id = target_year_id
    AND old_c.school_id = p_school_id;

  -- Insert enrollments with mapped class IDs
  INSERT INTO class_enrollments (
    student_id,
    class_id,
    school_year_id
  )
  SELECT DISTINCT
    ce.student_id,
    cm.new_id,
    target_year_id
  FROM class_enrollments ce
  JOIN class_mapping cm ON ce.class_id = cm.old_id
  WHERE ce.school_year_id = source_year_id
    AND NOT EXISTS (
      SELECT 1 FROM class_enrollments ce2
      WHERE ce2.student_id = ce.student_id
        AND ce2.school_year_id = target_year_id
    );

  GET DIAGNOSTICS enrollment_count = ROW_COUNT;

  -- Update students' class_id to reflect new year
  -- FIXED: Directly use the class_id from the new enrollment
  UPDATE students s
  SET class_id = ce.class_id
  FROM class_enrollments ce
  WHERE s.id = ce.student_id
    AND ce.school_year_id = target_year_id;

  RETURN enrollment_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;