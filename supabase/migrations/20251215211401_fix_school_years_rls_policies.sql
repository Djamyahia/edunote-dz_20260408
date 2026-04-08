/*
  # Fix School Years RLS Policies
  
  1. Problem
    - The current RLS policies are causing violations when inserting new school years
    - The WITH CHECK clause is referencing the table in a way that creates issues
    
  2. Solution
    - Drop existing conflicting policies
    - Create simplified policies that properly check user role and school_id
    - Separate INSERT policy with simpler validation
    - Keep SELECT, UPDATE, DELETE policies for admins
    
  3. Security
    - Only authenticated users from the same school can view school years
    - Only admins can insert, update, and delete school years
    - Policies validate against the users table to check role and school_id
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Admins can manage school years" ON school_years;
DROP POLICY IF EXISTS "Allow insert school years" ON school_years;
DROP POLICY IF EXISTS "Users can view school years of their school" ON school_years;
DROP POLICY IF EXISTS "select school year" ON school_years;

-- SELECT: All authenticated users can view school years from their school
CREATE POLICY "Users can view their school years"
  ON school_years
  FOR SELECT
  TO authenticated
  USING (
    school_id IN (
      SELECT school_id 
      FROM users 
      WHERE id = auth.uid()
    )
  );

-- INSERT: Only admins can insert school years for their school
CREATE POLICY "Admins can insert school years"
  ON school_years
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM users 
      WHERE users.id = auth.uid() 
        AND users.role = 'admin'
        AND users.school_id = school_years.school_id
    )
  );

-- UPDATE: Only admins can update school years of their school
CREATE POLICY "Admins can update school years"
  ON school_years
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM users 
      WHERE users.id = auth.uid() 
        AND users.role = 'admin'
        AND users.school_id = school_years.school_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM users 
      WHERE users.id = auth.uid() 
        AND users.role = 'admin'
        AND users.school_id = school_years.school_id
    )
  );

-- DELETE: Only admins can delete school years of their school
CREATE POLICY "Admins can delete school years"
  ON school_years
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM users 
      WHERE users.id = auth.uid() 
        AND users.role = 'admin'
        AND users.school_id = school_years.school_id
    )
  );
