/*
  # Update get_active_school_year_details for super admin support

  1. Changes
    - Add optional p_school_id parameter
    - Super admins can specify which school to get the active year for
    - Regular users still use their own school_id
*/

CREATE OR REPLACE FUNCTION public.get_active_school_year_details(
  p_user_id uuid,
  p_school_id uuid DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_school_id uuid;
  v_user_role text;
  v_result json;
BEGIN
  -- Get user's role and school_id
  SELECT role, school_id INTO v_user_role, v_school_id
  FROM users
  WHERE id = p_user_id;
  
  IF v_user_role IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  -- For super_admin, use provided school_id or return null if not provided
  IF v_user_role = 'super_admin' THEN
    IF p_school_id IS NOT NULL THEN
      v_school_id := p_school_id;
    ELSE
      -- No school specified for super_admin, return null
      RETURN NULL;
    END IF;
  END IF;
  
  -- For regular users, school_id must exist
  IF v_school_id IS NULL THEN
    RAISE EXCEPTION 'User has no school assigned';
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