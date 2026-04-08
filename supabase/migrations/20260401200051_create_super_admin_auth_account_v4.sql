/*
  # Create Auth Account for Super Admin (v4)

  Now that the trigger skips existing public.users rows,
  we can safely insert into auth.users for the super admin.
*/

DO $$
DECLARE
  v_user_id uuid := '72266ab1-8dec-44bf-87c8-42145bb66c52';
  v_username text := 'pdejhsqjdg';
  v_password_hash text := '$2a$06$AwlTzn5Z9Fdq.pWIVmfOXut6BWeHmAamBKUZJ3wd5QBHKJpURH30i';
  v_auth_email text;
BEGIN
  v_auth_email := v_user_id || '@' || v_username || '.edunote.local';

  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_user_id) THEN
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      role,
      aud
    ) VALUES (
      v_user_id,
      '00000000-0000-0000-0000-000000000000',
      v_auth_email,
      v_password_hash,
      now(),
      now(),
      now(),
      '{"provider":"username","providers":["username"]}',
      '{}',
      false,
      'authenticated',
      'authenticated'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.identities WHERE user_id = v_user_id) THEN
    INSERT INTO auth.identities (
      id,
      user_id,
      provider_id,
      provider,
      identity_data,
      created_at,
      updated_at,
      last_sign_in_at
    ) VALUES (
      gen_random_uuid(),
      v_user_id,
      v_auth_email,
      'email',
      jsonb_build_object('sub', v_user_id::text, 'email', v_auth_email),
      now(),
      now(),
      now()
    );
  END IF;
END $$;
