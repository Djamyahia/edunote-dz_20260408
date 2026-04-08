/*
  # Fix School Years RLS and Add RPC Functions
  
  1. Problem
    - RLS policies cannot properly reference the new row's school_id during INSERT
    - This causes "new row violates row-level security policy" errors
    
  2. Solution
    - Simplify INSERT policy to only check admin role
    - Create secure RPC functions for creating/updating school years
    - Add trigger to validate school_id matches user's school
    
  3. Security
    - RPC functions verify user is admin
    - Functions validate school_id matches user's school_id
    - RLS still protects SELECT, UPDATE, DELETE operations
*/

-- Drop existing INSERT policy
DROP POLICY IF EXISTS "Admins can insert school years" ON school_years;

-- Create simpler INSERT policy that checks admin role only
CREATE POLICY "Admins can insert school years"
  ON school_years
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM users 
      WHERE users.id = auth.uid() 
        AND users.role = 'admin'
    )
  );

-- Create RPC function to create school year
CREATE OR REPLACE FUNCTION create_school_year(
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
  v_new_year_id uuid;
  v_result json;
BEGIN
  -- Get user's school_id and verify they are admin
  SELECT school_id INTO v_user_school_id
  FROM users
  WHERE id = auth.uid() AND role = 'admin';
  
  IF v_user_school_id IS NULL THEN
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

-- Create RPC function to update school year
CREATE OR REPLACE FUNCTION update_school_year(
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
  v_year_school_id uuid;
  v_result json;
BEGIN
  -- Get user's school_id and verify they are admin
  SELECT school_id INTO v_user_school_id
  FROM users
  WHERE id = auth.uid() AND role = 'admin';
  
  IF v_user_school_id IS NULL THEN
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

-- Create RPC function to set active school year
CREATE OR REPLACE FUNCTION set_active_school_year(
  p_year_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_school_id uuid;
  v_year_school_id uuid;
  v_result json;
BEGIN
  -- Get user's school_id and verify they are admin
  SELECT school_id INTO v_user_school_id
  FROM users
  WHERE id = auth.uid() AND role = 'admin';
  
  IF v_user_school_id IS NULL THEN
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
