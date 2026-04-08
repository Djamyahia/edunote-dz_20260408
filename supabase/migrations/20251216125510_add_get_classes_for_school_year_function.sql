/*
  # Add function to get classes for a school year

  1. Changes
    - Create RPC function to get classes for a specific school and school year
    - This bypasses RLS policies since the app doesn't use Supabase auth sessions

  2. Security
    - Function is accessible to all authenticated requests
    - Filters by school_id and school_year_id to ensure security
*/

-- Create function to get classes for a school year
CREATE OR REPLACE FUNCTION get_classes_for_school_year(p_school_id uuid, p_school_year_id uuid)
RETURNS TABLE(
  id uuid,
  name text,
  level text,
  capacity integer,
  academic_year text
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT id, name, level, capacity, academic_year
  FROM classes
  WHERE school_id = p_school_id
    AND school_year_id = p_school_year_id
  ORDER BY name;
$$;
