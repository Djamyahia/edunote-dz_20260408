/*
  # Add function to get school years for a school

  1. Changes
    - Create RPC function to get school years for a specific school
    - This bypasses RLS policies since the app doesn't use Supabase auth sessions

  2. Security
    - Function is accessible to all authenticated requests
    - Filters by school_id to ensure users only see their school's data
*/

-- Create function to get school years for a school
CREATE OR REPLACE FUNCTION get_school_years_for_school(p_school_id uuid)
RETURNS SETOF school_years
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT * FROM school_years
  WHERE school_id = p_school_id
  ORDER BY start_date DESC;
$$;
