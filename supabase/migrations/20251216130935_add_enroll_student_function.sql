/*
  # Add function to enroll a student in a class

  1. Changes
    - Create RPC function to enroll a student in a class for a specific school year
    - This bypasses RLS policies since the app doesn't use Supabase auth sessions

  2. Security
    - Function is accessible to all authenticated requests
    - Returns success status
*/

-- Create function to enroll a student
CREATE OR REPLACE FUNCTION enroll_student(
  p_student_id uuid,
  p_class_id uuid,
  p_school_year_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_enrollment_exists boolean;
BEGIN
  -- Check if enrollment already exists
  SELECT EXISTS(
    SELECT 1 FROM class_enrollments
    WHERE student_id = p_student_id
      AND school_year_id = p_school_year_id
  ) INTO v_enrollment_exists;

  IF v_enrollment_exists THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Student already enrolled in this school year'
    );
  END IF;

  -- Insert the enrollment
  INSERT INTO class_enrollments (student_id, class_id, school_year_id)
  VALUES (p_student_id, p_class_id, p_school_year_id);

  RETURN json_build_object('success', true);
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;
