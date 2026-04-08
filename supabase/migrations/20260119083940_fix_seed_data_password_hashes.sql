/*
  # Fix Seed Data Password Hashes

  1. Changes
    - Update all users with plain text passwords to use proper bcrypt hashes
    - Ensures passwords work with the login_user function that uses crypt() for verification
    
  2. Security
    - All passwords are now properly hashed using bcrypt
    - Maintains compatibility with the crypt() verification in login_user function
*/

-- Update all users where password_hash appears to be plain text (not a bcrypt hash)
-- Bcrypt hashes start with $2a$, $2b$, or $2y$ and are 60 characters long
UPDATE users
SET password_hash = crypt(password_hash, gen_salt('bf'))
WHERE password_hash IS NOT NULL 
  AND password_hash != ''
  AND NOT (password_hash LIKE '$2a$%' OR password_hash LIKE '$2b$%' OR password_hash LIKE '$2y$%');
