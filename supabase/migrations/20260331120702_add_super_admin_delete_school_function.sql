/*
  # Add super admin delete school function

  1. New Functions
    - `super_admin_delete_school(p_user_id uuid, p_school_id uuid)` - Completely deletes a school and all associated data
      - Verifies the caller is a super_admin
      - Deletes all users belonging to the school (which cascades to students, parents, enrollments, etc.)
      - Deletes the school record itself (which cascades to classes, subjects, school_years, etc.)
      - Returns true on success

  2. Security
    - Only super_admin users can call this function
    - Uses SECURITY DEFINER to bypass RLS
*/

CREATE OR REPLACE FUNCTION super_admin_delete_school(p_user_id UUID, p_school_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role INTO v_role FROM users WHERE id = p_user_id;
  IF v_role IS NULL OR v_role != 'super_admin' THEN
    RAISE EXCEPTION 'Only super admins can delete schools';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM schools WHERE id = p_school_id) THEN
    RAISE EXCEPTION 'School not found';
  END IF;

  DELETE FROM auth.identities WHERE user_id IN (
    SELECT au.id FROM auth.users au
    INNER JOIN public.users pu ON au.id = pu.id
    WHERE pu.school_id = p_school_id
  );

  DELETE FROM auth.users WHERE id IN (
    SELECT id FROM public.users WHERE school_id = p_school_id
  );

  DELETE FROM public.users WHERE school_id = p_school_id;

  DELETE FROM schools WHERE id = p_school_id;

  RETURN TRUE;
END;
$$;
