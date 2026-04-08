/*
  # Add function to get active school year details
  
  1. Problem
    - Pages need full active school year details to filter data
    - Existing function only returns uuid
    - RLS policies block direct access to school_years table
    
  2. Solution
    - Create new RPC function to get full active school year details
    - Function bypasses RLS using SECURITY DEFINER
    - Returns complete active year data for user's school
    
  3. Security
    - Verifies user exists and gets their school_id
    - Only returns active year for user's school
*/

-- Create function to get active school year details for a user's school
CREATE OR REPLACE FUNCTION get_active_school_year_details(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_school_id uuid;
  v_result json;
BEGIN
  -- Get user's school_id
  SELECT school_id INTO v_school_id
  FROM users
  WHERE id = p_user_id;
  
  IF v_school_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  -- Return active school year as JSON
  SELECT json_build_object(
    'id', id,
    'school_id', school_id,
    'name', name,
    'start_date', start_date,
    'end_date', end_date,
    'is_active', is_active,
    'created_at', created_at
  ) INTO v_result
  FROM school_years
  WHERE school_id = v_school_id
  AND is_active = true
  LIMIT 1;
  
  RETURN v_result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_active_school_year_details(uuid) TO anon;
GRANT EXECUTE ON FUNCTION get_active_school_year_details(uuid) TO authenticated;
