/*
  # Add function to get auth email for user

  1. Purpose
    - Gets the auth.users email for a given user_id
    - Needed because auth email might be different from users.email

  2. Security
    - Security definer to access auth schema
    - Returns email for login purposes
*/

CREATE OR REPLACE FUNCTION get_auth_email(p_user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  auth_email TEXT;
BEGIN
  SELECT email INTO auth_email
  FROM auth.users
  WHERE id = p_user_id;
  
  RETURN auth_email;
END;
$$;
