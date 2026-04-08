/*
  # Fix super_admin_create_school to return school ID

  1. Changes
    - Drop and recreate the function to return UUID instead of JSON
    - This simplifies the frontend code that needs the school ID
*/

DROP FUNCTION IF EXISTS super_admin_create_school(uuid, text, text, text, text, text, text, text);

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
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_super_admin boolean;
  v_school_id uuid;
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

  RETURN v_school_id;
END;
$$;