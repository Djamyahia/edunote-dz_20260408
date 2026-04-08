/*
  # Fix super admin auth password

  1. Changes
    - Update the auth.users encrypted_password to be a proper bcrypt hash
    - Password remains "admin12345678" but properly hashed in auth table
*/

-- Update the super_admin auth password to be properly hashed
UPDATE auth.users
SET encrypted_password = crypt('admin12345678', gen_salt('bf'))
WHERE id = '4f6b23dc-c5de-47ac-97ff-fd751006640d';