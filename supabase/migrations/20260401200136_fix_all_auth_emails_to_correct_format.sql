/*
  # Fix all auth.users emails to use correct format

  ## Problem
  Auth emails must be {userId}@{username}.edunote.local for the login to work.
  Some users were created with old format {username}@{schoolId}.edunote.local,
  and parents have their real email address.

  The login function (login_user RPC) verifies credentials, then
  supabase.auth.signInWithPassword is called using {userId}@{username}.edunote.local.
  If the auth email doesn't match, signInWithPassword fails and no session is created,
  causing all RLS-protected operations to fail.

  ## Changes
  - Updates all mismatched auth.users emails to {userId}@{username}.edunote.local
  - Updates corresponding auth.identities records
*/

DO $$
DECLARE
  v_rec RECORD;
  v_expected_email text;
BEGIN
  FOR v_rec IN
    SELECT u.id, u.username, au.email as current_email
    FROM public.users u
    JOIN auth.users au ON au.id = u.id
    WHERE au.email != (u.id::text || '@' || u.username || '.edunote.local')
  LOOP
    v_expected_email := v_rec.id::text || '@' || v_rec.username || '.edunote.local';

    UPDATE auth.users
    SET email = v_expected_email, updated_at = now()
    WHERE id = v_rec.id;

    UPDATE auth.identities
    SET
      provider_id = v_expected_email,
      identity_data = jsonb_build_object('sub', v_rec.id::text, 'email', v_expected_email),
      updated_at = now()
    WHERE user_id = v_rec.id;
  END LOOP;
END $$;
