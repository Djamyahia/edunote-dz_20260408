/*
  # Ensure Super Admin Exists in public.users

  1. Changes
    - Insert super admin user in public.users table if not exists
    - This ensures RLS policies can check the user's role
    - The super admin has school_id matching auth metadata for auth signin

  2. Security
    - Super admin can access all schools via RLS policies
    - Password is properly hashed using bcrypt
*/

-- Insert super admin into public.users if not exists
INSERT INTO public.users (
  id,
  school_id,
  username,
  email,
  password_hash,
  role,
  first_name,
  last_name,
  first_name_ar,
  last_name_ar,
  is_active,
  must_change_password,
  created_at
)
VALUES (
  '4f6b23dc-c5de-47ac-97ff-fd751006640d',
  '2089ae1a-36b3-4afc-be9a-5bb651351230',
  'superadmin2006',
  'superadmin2006@2089ae1a-36b3-4afc-be9a-5bb651351230.edunote.local',
  crypt('admin12345678', gen_salt('bf')),
  'super_admin',
  'Super',
  'Admin',
  'سوبر',
  'أدمين',
  true,
  false,
  now()
)
ON CONFLICT (id) DO UPDATE SET
  school_id = EXCLUDED.school_id,
  email = EXCLUDED.email,
  password_hash = EXCLUDED.password_hash,
  username = EXCLUDED.username;
