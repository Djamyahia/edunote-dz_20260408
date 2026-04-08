/*
  # Fix auth.identities provider_id to use email address

  ## Problem
  For the 'email' provider, GoTrue requires provider_id = email address.
  All existing identities have provider_id = user_id (UUID), which causes
  GoTrue to fail with "Database error querying schema" during signInWithPassword
  because it looks up identities by provider_id = email and finds nothing.

  ## Fix
  Update all auth.identities rows where provider = 'email' to set
  provider_id = the user's auth email address.
*/

UPDATE auth.identities i
SET 
  provider_id = au.email,
  updated_at = now()
FROM auth.users au
WHERE i.user_id = au.id
  AND i.provider = 'email'
  AND i.provider_id != au.email;
