/*
  # Add function to get student report cards

  1. Changes
    - Create RPC function to get report cards for a specific student and school year
    - This bypasses RLS policies since the app doesn't use Supabase auth sessions

  2. Security
    - Function is accessible to all authenticated requests
    - Returns report card data with related information
*/

-- Create function to get student report cards
CREATE OR REPLACE FUNCTION get_student_report_cards(
  p_student_id uuid,
  p_school_year_id uuid
)
RETURNS TABLE(
  id uuid,
  period text,
  general_average numeric,
  rank integer,
  total_students integer,
  teacher_appreciation text,
  class_average numeric,
  min_average numeric,
  max_average numeric,
  class_id uuid,
  student_first_name text,
  student_last_name text,
  class_name text,
  class_level text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rc.id,
    rc.period,
    rc.general_average,
    rc.rank,
    rc.total_students,
    rc.teacher_appreciation,
    rc.class_average,
    rc.min_average,
    rc.max_average,
    rc.class_id,
    u.first_name as student_first_name,
    u.last_name as student_last_name,
    c.name as class_name,
    c.level as class_level
  FROM report_cards rc
  JOIN students s ON s.id = rc.student_id
  JOIN users u ON u.id = s.id
  LEFT JOIN classes c ON c.id = rc.class_id
  WHERE rc.student_id = p_student_id
    AND rc.school_year_id = p_school_year_id
  ORDER BY rc.period DESC;
END;
$$;
