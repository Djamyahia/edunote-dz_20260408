/*
  # Recreate super admin auth account with correct metadata

  1. Changes
    - Delete and recreate the auth account for super_admin with proper password and metadata
    - Includes all required metadata to avoid trigger errors
*/

-- First, delete existing auth records (with cascade to handle sessions/identities)
DELETE FROM auth.users WHERE id = '4f6b23dc-c5de-47ac-97ff-fd751006640d';

-- Recreate auth.users with proper password hash and metadata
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
  aud,
  role,
  confirmation_token,
  recovery_token
)
VALUES (
  '4f6b23dc-c5de-47ac-97ff-fd751006640d',
  '00000000-0000-0000-0000-000000000000',
  'superadmin2006@2089ae1a-36b3-4afc-be9a-5bb651351230.edunote.local',
  crypt('admin12345678', gen_salt('bf')),
  now(),
  now(),
  now(),
  '{"provider":"email","providers":["email"]}',
  jsonb_build_object(
    'username', 'superadmin2006',
    'first_name', 'Super',
    'last_name', 'Admin',
    'role', 'super_admin',
    'school_id', '2089ae1a-36b3-4afc-be9a-5bb651351230'
  ),
  'authenticated',
  'authenticated',
  '',
  ''
);

-- Recreate identity
INSERT INTO auth.identities (
  id,
  user_id,
  provider_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
)
VALUES (
  gen_random_uuid(),
  '4f6b23dc-c5de-47ac-97ff-fd751006640d',
  '4f6b23dc-c5de-47ac-97ff-fd751006640d',
  format('{"sub":"%s","email":"%s"}', '4f6b23dc-c5de-47ac-97ff-fd751006640d', 'superadmin2006@2089ae1a-36b3-4afc-be9a-5bb651351230.edunote.local')::jsonb,
  'email',
  now(),
  now(),
  now()
);