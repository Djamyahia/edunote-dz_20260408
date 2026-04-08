/*
  # Fix School Years RPC Functions to Use User ID Parameter
  
  1. Problem
    - Application doesn't use Supabase Auth (auth.uid() returns NULL)
    - Uses custom authentication with user data stored in localStorage
    - RPC functions need to accept user_id as parameter
    
  2. Solution
    - Update all RPC functions to accept p_user_id parameter
    - Verify user is admin by checking user_id directly
    - Maintain same security checks (admin role, school_id match)
    
  3. Security
    - Functions verify user_id corresponds to an admin user
    - Functions validate school_id matches user's school
    - Same security model as existing login_user function
*/

-- Drop existing functions
DROP FUNCTION IF EXISTS create_school_year(text, date, date, boolean);
DROP FUNCTION IF EXISTS update_school_year(uuid, text, date, date);
DROP FUNCTION IF EXISTS set_active_school_year(uuid);

-- Create RPC function to create school year with user_id parameter
CREATE OR REPLACE FUNCTION create_school_year(
  p_user_id uuid,
  p_name text,
  p_start_date date,
  p_end_date date,
  p_is_active boolean DEFAULT false
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_school_id uuid;
  v_user_role text;
  v_new_year_id uuid;
  v_result json;
BEGIN
  -- Get user's school_id and role
  SELECT school_id, role INTO v_user_school_id, v_user_role
  FROM users
  WHERE id = p_user_id;
  
  IF v_user_school_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  IF v_user_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can create school years';
  END IF;
  
  -- If setting as active, deactivate other years first
  IF p_is_active THEN
    UPDATE school_years 
    SET is_active = false 
    WHERE school_id = v_user_school_id;
  END IF;
  
  -- Insert new school year
  INSERT INTO school_years (school_id, name, start_date, end_date, is_active)
  VALUES (v_user_school_id, p_name, p_start_date, p_end_date, p_is_active)
  RETURNING id INTO v_new_year_id;
  
  -- Return the created school year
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
  WHERE id = v_new_year_id;
  
  RETURN v_result;
END;
$$;

-- Create RPC function to update school year with user_id parameter
CREATE OR REPLACE FUNCTION update_school_year(
  p_user_id uuid,
  p_year_id uuid,
  p_name text,
  p_start_date date,
  p_end_date date
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_school_id uuid;
  v_user_role text;
  v_year_school_id uuid;
  v_result json;
BEGIN
  -- Get user's school_id and role
  SELECT school_id, role INTO v_user_school_id, v_user_role
  FROM users
  WHERE id = p_user_id;
  
  IF v_user_school_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  IF v_user_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can update school years';
  END IF;
  
  -- Get the school year's school_id
  SELECT school_id INTO v_year_school_id
  FROM school_years
  WHERE id = p_year_id;
  
  IF v_year_school_id IS NULL THEN
    RAISE EXCEPTION 'School year not found';
  END IF;
  
  IF v_year_school_id != v_user_school_id THEN
    RAISE EXCEPTION 'You can only update school years from your own school';
  END IF;
  
  -- Update school year
  UPDATE school_years
  SET 
    name = p_name,
    start_date = p_start_date,
    end_date = p_end_date
  WHERE id = p_year_id;
  
  -- Return the updated school year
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
  WHERE id = p_year_id;
  
  RETURN v_result;
END;
$$;

-- Create RPC function to set active school year with user_id parameter
CREATE OR REPLACE FUNCTION set_active_school_year(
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
  v_result json;
BEGIN
  -- Get user's school_id and role
  SELECT school_id, role INTO v_user_school_id, v_user_role
  FROM users
  WHERE id = p_user_id;
  
  IF v_user_school_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  IF v_user_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can set active school year';
  END IF;
  
  -- Get the school year's school_id
  SELECT school_id INTO v_year_school_id
  FROM school_years
  WHERE id = p_year_id;
  
  IF v_year_school_id IS NULL THEN
    RAISE EXCEPTION 'School year not found';
  END IF;
  
  IF v_year_school_id != v_user_school_id THEN
    RAISE EXCEPTION 'You can only activate school years from your own school';
  END IF;
  
  -- Deactivate all years for this school
  UPDATE school_years 
  SET is_active = false 
  WHERE school_id = v_user_school_id;
  
  -- Activate the selected year
  UPDATE school_years
  SET is_active = true
  WHERE id = p_year_id;
  
  -- Return the updated school year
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
  WHERE id = p_year_id;
  
  RETURN v_result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION create_school_year(uuid, text, date, date, boolean) TO anon;
GRANT EXECUTE ON FUNCTION create_school_year(uuid, text, date, date, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION update_school_year(uuid, uuid, text, date, date) TO anon;
GRANT EXECUTE ON FUNCTION update_school_year(uuid, uuid, text, date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION set_active_school_year(uuid, uuid) TO anon;
GRANT EXECUTE ON FUNCTION set_active_school_year(uuid, uuid) TO authenticated;
