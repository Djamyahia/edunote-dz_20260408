/*
  # Add password update function

  1. Functions
    - `verify_and_update_password` - Verify current password and update to new password
*/

CREATE OR REPLACE FUNCTION verify_and_update_password(
  current_pass text,
  new_pass text,
  user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_hash text;
BEGIN
  SELECT password_hash INTO current_hash
  FROM users
  WHERE id = user_id;

  IF current_hash = current_pass THEN
    UPDATE users
    SET password_hash = new_pass
    WHERE id = user_id;
    RETURN true;
  ELSE
    RETURN false;
  END IF;
END;
$$;
