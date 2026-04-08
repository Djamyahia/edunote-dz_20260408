/*
  # Add super_admin to users role constraint

  1. Changes
    - Drop existing role check constraint
    - Add new constraint including 'super_admin' role
    
  2. Security
    - Maintains data integrity by restricting role values
    - Adds super_admin as a valid role option
*/

-- Drop the existing constraint
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

-- Add new constraint with super_admin included
ALTER TABLE users ADD CONSTRAINT users_role_check 
  CHECK (role = ANY (ARRAY['admin'::text, 'teacher'::text, 'student'::text, 'parent'::text, 'super_admin'::text]));
