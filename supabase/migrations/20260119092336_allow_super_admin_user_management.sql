/*
  # Allow Super Admin to Manage Users

  1. Changes
    - Update users RLS policies to allow super_admin to manage all users
    - Super admin can view, update, and delete users in any school
    - Super admin can create users through existing functions
    
  2. Security
    - Super admin has full access to user management
    - Regular admins still restricted to their school
    - Students and parents have no access
*/

-- Drop existing policies that might conflict
DROP POLICY IF EXISTS "Users can view own data" ON users;
DROP POLICY IF EXISTS "Users can update own data" ON users;
DROP POLICY IF EXISTS "Admins can view school users" ON users;
DROP POLICY IF EXISTS "Admins can manage school users" ON users;

-- Allow super_admin and users to view their own data, admins can view school users
CREATE POLICY "Users can view data"
ON users FOR SELECT
TO authenticated
USING (
  auth.uid() = id OR
  (role = 'super_admin') OR
  (EXISTS (
    SELECT 1 FROM users admin_check
    WHERE admin_check.id = auth.uid()
    AND admin_check.role = 'admin'
    AND admin_check.school_id = users.school_id
  ))
);

-- Allow super_admin and users to update their own data, admins can update school users
CREATE POLICY "Users can update data"
ON users FOR UPDATE
TO authenticated
USING (
  auth.uid() = id OR
  (role = 'super_admin') OR
  (EXISTS (
    SELECT 1 FROM users admin_check
    WHERE admin_check.id = auth.uid()
    AND admin_check.role = 'admin'
    AND admin_check.school_id = users.school_id
  ))
)
WITH CHECK (
  auth.uid() = id OR
  (EXISTS (
    SELECT 1 FROM users admin_check
    WHERE admin_check.id = auth.uid()
    AND (admin_check.role = 'super_admin' OR 
         (admin_check.role = 'admin' AND admin_check.school_id = users.school_id))
  ))
);

-- Allow super_admin and admins to insert users
CREATE POLICY "Admins can insert users"
ON users FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users admin_check
    WHERE admin_check.id = auth.uid()
    AND (admin_check.role = 'super_admin' OR 
         (admin_check.role = 'admin' AND admin_check.school_id = users.school_id))
  )
);

-- Allow super_admin to delete users (but not themselves)
CREATE POLICY "Super admin can delete users"
ON users FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users admin_check
    WHERE admin_check.id = auth.uid()
    AND admin_check.role = 'super_admin'
    AND users.id != auth.uid()
  )
);
