/*
  # Add Function to Repair Student Class IDs
  
  1. Purpose
    - Fix students who have class_id pointing to classes from wrong school year
    - This can happen if students were manually moved or if duplication failed
    - Ensures students are enrolled in classes matching the active school year
    
  2. New Function
    - repair_student_class_ids: Updates students' class_id based on their current enrollment
    - Can be run for a specific school year or for all students
    
  3. Usage
    - Administrators can run this to fix data inconsistencies
    - Should be run after year duplication or when switching active years
*/

-- Function to repair student class IDs based on current enrollments
CREATE OR REPLACE FUNCTION repair_student_class_ids(
  p_school_year_id uuid DEFAULT NULL
)
RETURNS jsonb AS $$
DECLARE
  updated_count integer;
  result jsonb;
BEGIN
  -- If school_year_id is provided, update only for that year
  -- Otherwise, update all students based on their most recent enrollment
  
  IF p_school_year_id IS NOT NULL THEN
    -- Update students for specific school year
    UPDATE students s
    SET class_id = ce.class_id
    FROM class_enrollments ce
    WHERE s.id = ce.student_id
      AND ce.school_year_id = p_school_year_id
      AND (
        s.class_id IS NULL 
        OR s.class_id != ce.class_id
        OR NOT EXISTS (
          SELECT 1 FROM classes c 
          WHERE c.id = s.class_id 
          AND c.school_year_id = p_school_year_id
        )
      );
  ELSE
    -- Update all students based on their most recent enrollment
    UPDATE students s
    SET class_id = ce.class_id
    FROM (
      SELECT DISTINCT ON (ce.student_id)
        ce.student_id,
        ce.class_id
      FROM class_enrollments ce
      JOIN school_years sy ON ce.school_year_id = sy.id
      ORDER BY ce.student_id, sy.is_active DESC, sy.end_date DESC
    ) ce
    WHERE s.id = ce.student_id
      AND s.class_id != ce.class_id;
  END IF;
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  result := jsonb_build_object(
    'success', true,
    'students_updated', updated_count,
    'message', format('Successfully updated %s student class assignments', updated_count)
  );
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION repair_student_class_ids TO authenticated;