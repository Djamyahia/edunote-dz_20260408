/*
  # Fix all test user passwords

  1. Changes
    - Update all test user passwords to use proper bcrypt hashing
    - Password = username for all test accounts
    - Ensures login_user function works correctly

  2. Security
    - Uses pgcrypto gen_salt('bf') and crypt() for secure password hashing
*/

-- Update all test users with properly hashed passwords (password = username)
UPDATE users SET password_hash = crypt('ADMIN001', gen_salt('bf')) WHERE username = 'ADMIN001';
UPDATE users SET password_hash = crypt('PROF001', gen_salt('bf')) WHERE username = 'PROF001';
UPDATE users SET password_hash = crypt('PROF002', gen_salt('bf')) WHERE username = 'PROF002';
UPDATE users SET password_hash = crypt('PROF003', gen_salt('bf')) WHERE username = 'PROF003';
UPDATE users SET password_hash = crypt('ELEVE001', gen_salt('bf')) WHERE username = 'ELEVE001';
UPDATE users SET password_hash = crypt('ELEVE002', gen_salt('bf')) WHERE username = 'ELEVE002';
UPDATE users SET password_hash = crypt('ELEVE003', gen_salt('bf')) WHERE username = 'ELEVE003';
UPDATE users SET password_hash = crypt('ELEVE004', gen_salt('bf')) WHERE username = 'ELEVE004';
UPDATE users SET password_hash = crypt('ELEVE005', gen_salt('bf')) WHERE username = 'ELEVE005';
UPDATE users SET password_hash = crypt('ELEVE006', gen_salt('bf')) WHERE username = 'ELEVE006';
UPDATE users SET password_hash = crypt('ELEVE007', gen_salt('bf')) WHERE username = 'ELEVE007';
UPDATE users SET password_hash = crypt('ELEVE008', gen_salt('bf')) WHERE username = 'ELEVE008';
UPDATE users SET password_hash = crypt('PARENT001', gen_salt('bf')) WHERE username = 'PARENT001';
UPDATE users SET password_hash = crypt('PARENT002', gen_salt('bf')) WHERE username = 'PARENT002';
UPDATE users SET password_hash = crypt('PARENT003', gen_salt('bf')) WHERE username = 'PARENT003';
UPDATE users SET password_hash = crypt('PARENT004', gen_salt('bf')) WHERE username = 'PARENT004';
UPDATE users SET password_hash = crypt('PARENT005', gen_salt('bf')) WHERE username = 'PARENT005';
