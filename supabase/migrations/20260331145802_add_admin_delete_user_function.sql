/*
  # Add admin delete user function

  1. New Function
    - `admin_delete_user` - Allows school admins to delete users from their school
    - Validates the admin belongs to the same school as the user being deleted
    - Prevents admins from deleting themselves
    - Cascades to auth.users via the existing handle_user_delete trigger

  2. Security
    - SECURITY DEFINER to bypass RLS
    - Validates caller is an admin or super_admin
    - School-scoped: admins can only delete users in their own school
*/

CREATE OR REPLACE FUNCTION public.admin_delete_user(
  p_admin_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_admin_role text;
  v_admin_school_id uuid;
  v_user_school_id uuid;
BEGIN
  SELECT role, school_id INTO v_admin_role, v_admin_school_id
  FROM public.users
  WHERE id = p_admin_id;

  IF v_admin_role IS NULL OR (v_admin_role != 'admin' AND v_admin_role != 'super_admin') THEN
    RAISE EXCEPTION 'Only admins can delete users';
  END IF;

  IF p_admin_id = p_user_id THEN
    RAISE EXCEPTION 'Cannot delete your own account';
  END IF;

  SELECT school_id INTO v_user_school_id
  FROM public.users
  WHERE id = p_user_id;

  IF v_user_school_id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  IF v_admin_role = 'admin' AND v_admin_school_id != v_user_school_id THEN
    RAISE EXCEPTION 'Cannot delete users from another school';
  END IF;

  DELETE FROM public.parent_students WHERE parent_id = p_user_id OR student_id = p_user_id;
  DELETE FROM public.students WHERE id = p_user_id;
  DELETE FROM public.class_enrollments WHERE student_id = p_user_id;
  DELETE FROM public.account_activations WHERE user_id = p_user_id;
  DELETE FROM public.users WHERE id = p_user_id;

  RETURN true;

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION '%', SQLERRM;
END;
$$;
