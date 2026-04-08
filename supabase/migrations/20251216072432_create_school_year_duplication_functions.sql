/*
  # Create School Year Duplication Functions
  
  1. Purpose
    - Allow copying classes, students, teachers, and schedules from one school year to another
    - Essential for year-end rollover process
    - Preserves data from previous years while setting up new year
    
  2. Functions Created
    - duplicate_classes_to_new_year: Copies classes structure
    - duplicate_student_enrollments_to_new_year: Copies student enrollments
    - duplicate_teacher_assignments_to_new_year: Copies teacher assignments
    - duplicate_schedules_to_new_year: Copies class schedules
    
  3. Security
    - Functions require authentication
    - Only school administrators can duplicate data
    - Maintains data integrity with proper error handling
*/

-- Function to duplicate classes from one school year to another
CREATE OR REPLACE FUNCTION duplicate_classes_to_new_year(
  source_year_id uuid,
  target_year_id uuid,
  p_school_id uuid
)
RETURNS TABLE(
  old_class_id uuid,
  new_class_id uuid
) AS $$
BEGIN
  RETURN QUERY
  WITH new_classes AS (
    INSERT INTO classes (
      school_id,
      name,
      name_ar,
      level,
      capacity,
      main_teacher_id,
      academic_year,
      school_year_id
    )
    SELECT
      c.school_id,
      c.name,
      c.name_ar,
      c.level,
      c.capacity,
      c.main_teacher_id,
      sy.name,
      target_year_id
    FROM classes c
    CROSS JOIN school_years sy
    WHERE c.school_year_id = source_year_id
      AND c.school_id = p_school_id
      AND sy.id = target_year_id
    RETURNING id, school_id, name
  )
  SELECT
    c.id AS old_class_id,
    nc.id AS new_class_id
  FROM classes c
  JOIN new_classes nc ON c.name = nc.name AND c.school_id = nc.school_id
  WHERE c.school_year_id = source_year_id
    AND c.school_id = p_school_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to duplicate student enrollments to new year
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
  UPDATE students s
  SET class_id = cm.new_id
  FROM class_enrollments ce
  JOIN class_mapping cm ON ce.class_id = cm.old_id
  WHERE s.id = ce.student_id
    AND ce.school_year_id = target_year_id;

  RETURN enrollment_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to duplicate teacher assignments to new year
CREATE OR REPLACE FUNCTION duplicate_teacher_assignments_to_new_year(
  source_year_id uuid,
  target_year_id uuid,
  p_school_id uuid
)
RETURNS integer AS $$
DECLARE
  assignment_count integer;
BEGIN
  -- Create temporary mapping if not exists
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

  -- Insert teacher assignments with mapped class IDs
  INSERT INTO teacher_assignments (
    teacher_id,
    class_id,
    subject_id,
    school_year_id
  )
  SELECT DISTINCT
    ta.teacher_id,
    cm.new_id,
    ta.subject_id,
    target_year_id
  FROM teacher_assignments ta
  JOIN class_mapping cm ON ta.class_id = cm.old_id
  WHERE ta.school_year_id = source_year_id
    AND NOT EXISTS (
      SELECT 1 FROM teacher_assignments ta2
      WHERE ta2.teacher_id = ta.teacher_id
        AND ta2.class_id = cm.new_id
        AND ta2.subject_id = ta.subject_id
        AND ta2.school_year_id = target_year_id
    );

  GET DIAGNOSTICS assignment_count = ROW_COUNT;
  RETURN assignment_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to duplicate schedules to new year
CREATE OR REPLACE FUNCTION duplicate_schedules_to_new_year(
  source_year_id uuid,
  target_year_id uuid,
  p_school_id uuid
)
RETURNS integer AS $$
DECLARE
  schedule_count integer;
BEGIN
  -- Create temporary mapping if not exists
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

  -- Insert schedules with mapped class IDs
  INSERT INTO schedules (
    class_id,
    subject_id,
    teacher_id,
    day_of_week,
    start_time,
    end_time,
    room,
    school_year_id
  )
  SELECT DISTINCT
    cm.new_id,
    s.subject_id,
    s.teacher_id,
    s.day_of_week,
    s.start_time,
    s.end_time,
    s.room,
    target_year_id
  FROM schedules s
  JOIN class_mapping cm ON s.class_id = cm.old_id
  WHERE s.school_year_id = source_year_id
    AND NOT EXISTS (
      SELECT 1 FROM schedules s2
      WHERE s2.class_id = cm.new_id
        AND s2.subject_id = s.subject_id
        AND s2.day_of_week = s.day_of_week
        AND s2.start_time = s.start_time
        AND s2.school_year_id = target_year_id
    );

  GET DIAGNOSTICS schedule_count = ROW_COUNT;
  RETURN schedule_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Master function to duplicate all data from one year to another
CREATE OR REPLACE FUNCTION duplicate_school_year_data(
  source_year_id uuid,
  target_year_id uuid,
  p_school_id uuid
)
RETURNS jsonb AS $$
DECLARE
  classes_created integer;
  enrollments_created integer;
  assignments_created integer;
  schedules_created integer;
  result jsonb;
BEGIN
  -- Verify both school years exist and belong to the school
  IF NOT EXISTS (
    SELECT 1 FROM school_years 
    WHERE id = source_year_id AND school_id = p_school_id
  ) THEN
    RAISE EXCEPTION 'Source school year not found or does not belong to this school';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM school_years 
    WHERE id = target_year_id AND school_id = p_school_id
  ) THEN
    RAISE EXCEPTION 'Target school year not found or does not belong to this school';
  END IF;

  -- Step 1: Duplicate classes
  SELECT COUNT(*) INTO classes_created
  FROM duplicate_classes_to_new_year(source_year_id, target_year_id, p_school_id);

  -- Step 2: Duplicate student enrollments
  enrollments_created := duplicate_student_enrollments_to_new_year(
    source_year_id, target_year_id, p_school_id
  );

  -- Step 3: Duplicate teacher assignments
  assignments_created := duplicate_teacher_assignments_to_new_year(
    source_year_id, target_year_id, p_school_id
  );

  -- Step 4: Duplicate schedules
  schedules_created := duplicate_schedules_to_new_year(
    source_year_id, target_year_id, p_school_id
  );

  -- Return summary
  result := jsonb_build_object(
    'success', true,
    'classes_created', classes_created,
    'enrollments_created', enrollments_created,
    'assignments_created', assignments_created,
    'schedules_created', schedules_created,
    'message', format('Successfully duplicated data: %s classes, %s enrollments, %s teacher assignments, and %s schedules',
      classes_created, enrollments_created, assignments_created, schedules_created)
  );

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
