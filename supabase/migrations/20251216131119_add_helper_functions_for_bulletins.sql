/*
  # Add helper functions for loading bulletin data

  1. Changes
    - Create RPC function to get student grades for a trimester
    - Create RPC function to get class grades for an exam
    - Create RPC function to get subject appreciations

  2. Security
    - Functions are accessible to all authenticated requests
    - Bypass RLS policies since the app doesn't use Supabase auth sessions
*/

-- Function to get student grades for a trimester
CREATE OR REPLACE FUNCTION get_student_grades(
  p_student_id uuid,
  p_trimester integer,
  p_school_year_id uuid
)
RETURNS TABLE(
  exam_name text,
  grade_value numeric,
  coefficient integer,
  date date,
  subject_id uuid,
  subject_name text,
  class_id uuid
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    g.exam_name,
    g.grade_value,
    g.coefficient,
    g.date,
    g.subject_id,
    s.name as subject_name,
    g.class_id
  FROM grades g
  JOIN subjects s ON s.id = g.subject_id
  WHERE g.student_id = p_student_id
    AND g.trimester = p_trimester
    AND g.school_year_id = p_school_year_id
  ORDER BY s.name, g.date;
$$;

-- Function to get class grades for an exam
CREATE OR REPLACE FUNCTION get_class_grades_for_exam(
  p_exam_name text,
  p_subject_id uuid,
  p_class_id uuid,
  p_trimester integer,
  p_date date
)
RETURNS TABLE(
  grade_value numeric
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT grade_value
  FROM grades
  WHERE exam_name = p_exam_name
    AND subject_id = p_subject_id
    AND class_id = p_class_id
    AND trimester = p_trimester
    AND date = p_date
    AND grade_value > 0;
$$;

-- Function to get subject appreciations
CREATE OR REPLACE FUNCTION get_subject_appreciations(
  p_report_card_id uuid
)
RETURNS TABLE(
  subject_id uuid,
  appreciation text,
  subject_name text
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    sa.subject_id,
    sa.appreciation,
    s.name as subject_name
  FROM subject_appreciations sa
  JOIN subjects s ON s.id = sa.subject_id
  WHERE sa.report_card_id = p_report_card_id;
$$;
