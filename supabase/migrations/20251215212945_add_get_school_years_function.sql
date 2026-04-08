/*
  # Add function to get school years
  
  1. Problem
    - RLS policies use auth.uid() which returns NULL (app doesn't use Supabase Auth)
    - Users cannot read school_years table due to RLS blocking access
    
  2. Solution
    - Create RPC function that accepts user_id parameter
    - Function bypasses RLS using SECURITY DEFINER
    - Returns school years for user's school
    
  3. Security
    - Verifies user exists and gets their school_id
    - Only returns school years for user's school
*/

-- Create function to get school years for a user's school
CREATE OR REPLACE FUNCTION get_school_years(p_user_id uuid)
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
  
  -- Return school years as JSON array
  SELECT json_agg(
    json_build_object(
      'id', id,
      'school_id', school_id,
      'name', name,
      'start_date', start_date,
      'end_date', end_date,
      'is_active', is_active,
      'created_at', created_at
    ) ORDER BY start_date DESC
  ) INTO v_result
  FROM school_years
  WHERE school_id = v_school_id;
  
  RETURN COALESCE(v_result, '[]'::json);
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_school_years(uuid) TO anon;
GRANT EXECUTE ON FUNCTION get_school_years(uuid) TO authenticated;
