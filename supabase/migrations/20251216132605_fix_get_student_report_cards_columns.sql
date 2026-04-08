/*
  # Fix get_student_report_cards function column names

  1. Changes
    - Update function to use correct column names: class_min/class_max instead of min_average/max_average
    
  2. Notes
    - The report_cards table uses class_min and class_max, not min_average and max_average
*/

-- Drop and recreate function with correct column names
DROP FUNCTION IF EXISTS get_student_report_cards(uuid, uuid);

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
    rc.class_min as min_average,
    rc.class_max as max_average,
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
