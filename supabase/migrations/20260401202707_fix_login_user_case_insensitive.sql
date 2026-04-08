/*
  # Make login_user case-insensitive on username

  ## Problem
  After lowercasing all usernames in the DB, users who type ADMIN001
  instead of admin001 get login failures because the function does 
  exact string matching.

  ## Fix
  Use LOWER() on both sides of the username comparison in both 
  overloads of login_user.
*/

-- Overload with school_id parameter
CREATE OR REPLACE FUNCTION public.login_user(p_username text, p_password text, p_school_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_user json;
  v_user_id uuid;
BEGIN
  SELECT 
    u.id,
    json_build_object(
      'id', u.id,
      'school_id', u.school_id,
      'username', u.username,
      'email', u.email,
      'phone', u.phone,
      'role', u.role,
      'first_name', u.first_name,
      'last_name', u.last_name,
      'first_name_ar', u.first_name_ar,
      'last_name_ar', u.last_name_ar,
      'is_active', u.is_active,
      'must_change_password', u.must_change_password,
      'avatar_url', u.avatar_url,
      'created_at', u.created_at,
      'last_login', u.last_login,
      'temporary_password', u.temporary_password
    )
  INTO v_user_id, v_user
  FROM users u
  WHERE (LOWER(u.username) = LOWER(p_username) OR LOWER(u.email) = LOWER(p_username))
    AND u.school_id = p_school_id
    AND u.password_hash = crypt(p_password, u.password_hash)
    AND u.is_active = true;
  
  IF v_user IS NOT NULL THEN
    UPDATE users
    SET last_login = now()
    WHERE id = v_user_id;
  END IF;
  
  RETURN v_user;
END;
$function$;

-- Overload without school_id (used by super admin login)
CREATE OR REPLACE FUNCTION public.login_user(p_username text, p_password text)
RETURNS TABLE(id uuid, email text, full_name text, role text, school_id uuid, username text, must_change_password boolean, temporary_password text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_user RECORD;
BEGIN
  SELECT u.* INTO v_user
  FROM users u
  WHERE (LOWER(u.username) = LOWER(p_username) OR LOWER(u.email) = LOWER(p_username))
    AND u.password_hash = crypt(p_password, u.password_hash)
    AND u.is_active = true;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  UPDATE users u
  SET last_login = now()
  WHERE u.id = v_user.id;

  RETURN QUERY
  SELECT 
    v_user.id,
    v_user.email,
    (v_user.first_name || ' ' || v_user.last_name) as full_name,
    v_user.role,
    v_user.school_id,
    v_user.username,
    v_user.must_change_password,
    v_user.temporary_password;
END;
$function$;
