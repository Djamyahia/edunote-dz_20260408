/*
  # Update subject functions for bilingual support

  1. Changes
    - Drop and recreate RPC functions to return both French and Arabic names
    - Frontend will choose which name to display based on language setting

  2. Notes
    - name column contains French names
    - name_ar column contains Arabic names
*/

-- Drop existing functions
DROP FUNCTION IF EXISTS get_student_grades(uuid, integer, uuid);
DROP FUNCTION IF EXISTS get_subject_appreciations(uuid);

-- Recreate get_student_grades to return both language names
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
  subject_name_ar text,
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
    s.name_ar as subject_name_ar,
    g.class_id
  FROM grades g
  JOIN subjects s ON s.id = g.subject_id
  WHERE g.student_id = p_student_id
    AND g.trimester = p_trimester
    AND g.school_year_id = p_school_year_id
  ORDER BY s.name, g.date;
$$;

-- Recreate get_subject_appreciations to return both language names
CREATE OR REPLACE FUNCTION get_subject_appreciations(
  p_report_card_id uuid
)
RETURNS TABLE(
  subject_id uuid,
  appreciation text,
  subject_name text,
  subject_name_ar text
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    sa.subject_id,
    sa.appreciation,
    s.name as subject_name,
    s.name_ar as subject_name_ar
  FROM subject_appreciations sa
  JOIN subjects s ON s.id = sa.subject_id
  WHERE sa.report_card_id = p_report_card_id;
$$;
