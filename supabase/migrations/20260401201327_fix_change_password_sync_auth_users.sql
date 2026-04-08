/*
  # Fix change_user_password to sync auth.users encrypted_password

  When a user changes their password, both public.users.password_hash
  AND auth.users.encrypted_password must be updated. Previously only
  public.users was updated, so the next signInWithPassword would fail
  because auth.users still had the old hash.
*/

CREATE OR REPLACE FUNCTION public.change_user_password(p_user_id uuid, p_new_password text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'extensions'
AS $$
DECLARE
  v_new_hash text;
  v_updated_user json;
BEGIN
  v_new_hash := crypt(p_new_password, gen_salt('bf'));

  UPDATE public.users
  SET
    password_hash = v_new_hash,
    temporary_password = NULL,
    must_change_password = false,
    is_active = true
  WHERE id = p_user_id
  RETURNING json_build_object(
    'id', id,
    'school_id', school_id,
    'username', username,
    'email', email,
    'phone', phone,
    'role', role,
    'first_name', first_name,
    'last_name', last_name,
    'first_name_ar', first_name_ar,
    'last_name_ar', last_name_ar,
    'is_active', is_active,
    'must_change_password', must_change_password,
    'avatar_url', avatar_url,
    'created_at', created_at,
    'last_login', last_login
  ) INTO v_updated_user;

  -- Also update auth.users so signInWithPassword works after password change
  UPDATE auth.users
  SET encrypted_password = v_new_hash, updated_at = now()
  WHERE id = p_user_id;

  RETURN v_updated_user;
END;
$$;
