/*
  # Add is_active column to schools table

  1. Changes
    - Add is_active column to schools table with default value true
    - Update super_admin_toggle_school_status to toggle both school and users status
    - Allow super admin to hide/show entire schools
    
  2. Security
    - Only super_admin can toggle school status
    - RLS policies remain unchanged as they filter by school_id
*/

-- Add is_active column to schools table
ALTER TABLE schools 
ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true NOT NULL;

-- Update the toggle function to handle both school and users
CREATE OR REPLACE FUNCTION super_admin_toggle_school_status(
  p_user_id uuid,
  p_school_id uuid,
  p_new_status boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_super_admin boolean;
BEGIN
  -- Check if user is super admin
  SELECT (role = 'super_admin')
  INTO v_is_super_admin
  FROM users
  WHERE id = p_user_id;
  
  IF NOT v_is_super_admin THEN
    RAISE EXCEPTION 'Access denied: super_admin role required';
  END IF;

  -- Update school status
  UPDATE schools
  SET is_active = p_new_status
  WHERE id = p_school_id;

  -- Update all users' status in the school
  UPDATE users
  SET is_active = p_new_status
  WHERE school_id = p_school_id AND role != 'super_admin';

  RETURN jsonb_build_object(
    'success', true,
    'school_id', p_school_id,
    'status', p_new_status
  );
END;
$$;

-- Drop and recreate list schools function to return is_active status
DROP FUNCTION IF EXISTS super_admin_list_schools(uuid);

CREATE OR REPLACE FUNCTION super_admin_list_schools(p_user_id uuid)
RETURNS TABLE (
  id uuid,
  name text,
  name_ar text,
  city text,
  wilaya text,
  address text,
  phone text,
  email text,
  is_active boolean,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_super_admin boolean;
BEGIN
  -- Check if user is super admin
  SELECT (role = 'super_admin')
  INTO v_is_super_admin
  FROM users
  WHERE users.id = p_user_id;
  
  IF NOT v_is_super_admin THEN
    RAISE EXCEPTION 'Access denied: super_admin role required';
  END IF;

  -- Return all schools with their status
  RETURN QUERY
  SELECT 
    s.id,
    s.name,
    s.name_ar,
    s.city,
    s.wilaya,
    s.address,
    s.phone,
    s.email,
    s.is_active,
    s.created_at
  FROM schools s
  ORDER BY s.name;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION super_admin_list_schools(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION super_admin_toggle_school_status(uuid, uuid, boolean) TO authenticated;
