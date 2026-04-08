/*
  # Fix super admin password hash

  1. Changes
    - Update the first super_admin's password_hash to be a proper bcrypt hash
    - Password remains "admin12345678" but properly hashed
*/

-- Update the super_admin password to be properly hashed
UPDATE users
SET password_hash = crypt('admin12345678', gen_salt('bf'))
WHERE id = '4f6b23dc-c5de-47ac-97ff-fd751006640d'
AND role = 'super_admin';