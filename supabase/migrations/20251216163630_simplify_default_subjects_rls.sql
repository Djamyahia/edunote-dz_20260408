/*
  # Simplify default_subjects RLS policies

  1. Changes
    - Drop restrictive RLS policies on default_subjects table
    - Create permissive policies to match other tables
    
  2. Reason
    - Application uses custom authentication (not Supabase Auth)
    - auth.uid() returns NULL, blocking all access
    - Other tables use permissive policies for compatibility
    
  3. Security
    - Application-level security through custom login function
    - School isolation maintained at application level
*/

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Users can view default subjects for their school" ON default_subjects;
DROP POLICY IF EXISTS "Admins can insert default subjects" ON default_subjects;
DROP POLICY IF EXISTS "Admins can update default subjects" ON default_subjects;
DROP POLICY IF EXISTS "Admins can delete default subjects" ON default_subjects;

-- Create permissive policy
CREATE POLICY "Enable all operations on default_subjects"
  ON default_subjects FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);