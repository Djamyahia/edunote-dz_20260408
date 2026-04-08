/*
  # Add Cascade Delete Trigger for Users

  1. Purpose
    - Automatically delete auth.users entry when a user is deleted from public.users
    - Ensures database consistency and proper cleanup
    - Prevents orphaned auth records

  2. Implementation
    - Create a BEFORE DELETE trigger on public.users
    - The trigger function deletes the corresponding auth.users entry
    - Uses SECURITY DEFINER to access auth schema

  3. Security
    - Function runs with SECURITY DEFINER to access auth schema
    - Only deletes the specific user being removed
*/

CREATE OR REPLACE FUNCTION public.handle_user_delete()
RETURNS trigger
SECURITY DEFINER
SET search_path = public, auth
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM auth.users WHERE id = OLD.id;
  RETURN OLD;
EXCEPTION
  WHEN OTHERS THEN
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS on_public_user_deleted ON public.users;

CREATE TRIGGER on_public_user_deleted
  BEFORE DELETE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_user_delete();

GRANT EXECUTE ON FUNCTION public.handle_user_delete() TO service_role;
