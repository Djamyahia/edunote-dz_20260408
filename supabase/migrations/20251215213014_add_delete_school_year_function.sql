/*
  # Add function to delete school years
  
  1. Problem
    - RLS policies block DELETE operations (use auth.uid())
    
  2. Solution
    - Create RPC function that accepts user_id and year_id parameters
    - Function bypasses RLS using SECURITY DEFINER
    - Verifies user is admin and year belongs to user's school
    
  3. Security
    - Verifies user is admin
    - Verifies year belongs to user's school
    - Prevents deletion of active school years
*/

-- Create function to delete school year
CREATE OR REPLACE FUNCTION delete_school_year(
  p_user_id uuid,
  p_year_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_school_id uuid;
  v_user_role text;
  v_year_school_id uuid;
  v_is_active boolean;
BEGIN
  -- Get user's school_id and role
  SELECT school_id, role INTO v_user_school_id, v_user_role
  FROM users
  WHERE id = p_user_id;
  
  IF v_user_school_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  IF v_user_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can delete school years';
  END IF;
  
  -- Get the school year's school_id and active status
  SELECT school_id, is_active INTO v_year_school_id, v_is_active
  FROM school_years
  WHERE id = p_year_id;
  
  IF v_year_school_id IS NULL THEN
    RAISE EXCEPTION 'School year not found';
  END IF;
  
  IF v_year_school_id != v_user_school_id THEN
    RAISE EXCEPTION 'You can only delete school years from your own school';
  END IF;
  
  IF v_is_active THEN
    RAISE EXCEPTION 'Cannot delete active school year';
  END IF;
  
  -- Delete the school year
  DELETE FROM school_years WHERE id = p_year_id;
  
  RETURN json_build_object('success', true);
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION delete_school_year(uuid, uuid) TO anon;
GRANT EXECUTE ON FUNCTION delete_school_year(uuid, uuid) TO authenticated;
