/*
  # Lowercase all auth emails to fix GoTrue sign-in

  ## Problem
  GoTrue internally lowercases emails during signInWithPassword lookup.
  But auth.users.email and auth.identities.provider_id store uppercase 
  usernames (e.g., @ADMIN001.edunote.local). This case mismatch causes
  GoTrue to fail with "Database error querying schema" because it can't
  cross-reference the identity record properly.

  ## Fix
  - Lowercase all auth.users.email values
  - Lowercase all auth.identities.provider_id values
  - Update identity_data email to lowercase
  - Update public.users.username to lowercase (so the frontend builds
    the correct lowercase auth email)
*/

-- 1. Lowercase auth.users.email
UPDATE auth.users
SET email = lower(email), updated_at = now()
WHERE email != lower(email);

-- 2. Lowercase auth.identities.provider_id and identity_data email
UPDATE auth.identities
SET 
  provider_id = lower(provider_id),
  identity_data = jsonb_set(
    identity_data,
    '{email}',
    to_jsonb(lower(identity_data->>'email'))
  ),
  updated_at = now()
WHERE provider_id != lower(provider_id);

-- 3. Lowercase public.users.username so the frontend constructs
--    the auth email in lowercase to match
UPDATE public.users
SET username = lower(username)
WHERE username != lower(username);
