/*
  # Add Super Admin School Management Functions

  1. Overview
    - Create RPC functions for super admins to manage schools
    - These functions bypass RLS by using SECURITY DEFINER
    - Functions validate that the caller is a super admin using p_user_id parameter

  2. New Functions
    - `super_admin_create_school` - Create a new school
    - `super_admin_update_school` - Update an existing school
    - `super_admin_delete_school` - Delete a school
    - `super_admin_list_schools` - List all schools

  3. Security
    - All functions check that p_user_id has role = 'super_admin'
    - Functions use SECURITY DEFINER to bypass RLS
    - Only super admins can execute these operations
*/

-- Function to create a school as super admin
CREATE OR REPLACE FUNCTION super_admin_create_school(
  p_user_id uuid,
  p_name text,
  p_city text,
  p_wilaya text,
  p_name_ar text DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_email text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_super_admin boolean;
  v_school_id uuid;
  v_result json;
BEGIN
  -- Check if user is super admin
  SELECT (role = 'super_admin')
  INTO v_is_super_admin
  FROM users
  WHERE id = p_user_id;

  IF NOT v_is_super_admin THEN
    RAISE EXCEPTION 'Only super admins can create schools';
  END IF;

  -- Create the school
  INSERT INTO schools (name, name_ar, city, wilaya, address, phone, email)
  VALUES (p_name, p_name_ar, p_city, p_wilaya, p_address, p_phone, p_email)
  RETURNING id INTO v_school_id;

  -- Return the created school
  SELECT json_build_object(
    'id', id,
    'name', name,
    'name_ar', name_ar,
    'city', city,
    'wilaya', wilaya,
    'address', address,
    'phone', phone,
    'email', email,
    'created_at', created_at
  )
  INTO v_result
  FROM schools
  WHERE id = v_school_id;

  RETURN v_result;
END;
$$;

-- Function to update a school as super admin
CREATE OR REPLACE FUNCTION super_admin_update_school(
  p_user_id uuid,
  p_school_id uuid,
  p_name text,
  p_city text,
  p_wilaya text,
  p_name_ar text DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_email text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_super_admin boolean;
  v_result json;
BEGIN
  -- Check if user is super admin
  SELECT (role = 'super_admin')
  INTO v_is_super_admin
  FROM users
  WHERE id = p_user_id;

  IF NOT v_is_super_admin THEN
    RAISE EXCEPTION 'Only super admins can update schools';
  END IF;

  -- Update the school
  UPDATE schools
  SET 
    name = p_name,
    name_ar = p_name_ar,
    city = p_city,
    wilaya = p_wilaya,
    address = p_address,
    phone = p_phone,
    email = p_email
  WHERE id = p_school_id;

  -- Return the updated school
  SELECT json_build_object(
    'id', id,
    'name', name,
    'name_ar', name_ar,
    'city', city,
    'wilaya', wilaya,
    'address', address,
    'phone', phone,
    'email', email,
    'created_at', created_at
  )
  INTO v_result
  FROM schools
  WHERE id = p_school_id;

  RETURN v_result;
END;
$$;

-- Function to delete a school as super admin
CREATE OR REPLACE FUNCTION super_admin_delete_school(
  p_user_id uuid,
  p_school_id uuid
)
RETURNS boolean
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
    RAISE EXCEPTION 'Only super admins can delete schools';
  END IF;

  -- Delete the school
  DELETE FROM schools WHERE id = p_school_id;

  RETURN true;
END;
$$;

-- Function to list all schools (super admin only)
CREATE OR REPLACE FUNCTION super_admin_list_schools(
  p_user_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_super_admin boolean;
  v_result json;
BEGIN
  -- Check if user is super admin
  SELECT (role = 'super_admin')
  INTO v_is_super_admin
  FROM users
  WHERE id = p_user_id;

  IF NOT v_is_super_admin THEN
    RAISE EXCEPTION 'Only super admins can list all schools';
  END IF;

  -- Return all schools
  SELECT json_agg(
    json_build_object(
      'id', id,
      'name', name,
      'name_ar', name_ar,
      'city', city,
      'wilaya', wilaya,
      'address', address,
      'phone', phone,
      'email', email,
      'created_at', created_at
    )
    ORDER BY name
  )
  INTO v_result
  FROM schools;

  RETURN COALESCE(v_result, '[]'::json);
END;
$$;