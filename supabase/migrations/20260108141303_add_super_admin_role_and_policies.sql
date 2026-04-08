/*
  # Add Super Admin Role and Global Access Policies

  1. Changes
    - Create RLS policies allowing super_admin full access to all tables
    - Super admin role value ('super_admin') can be used in users.role field
    
  2. Security
    - Super admin has read/write access to all data across all schools
    - Regular admins can only manage their own school
    - Impersonation mode is tracked in user session
*/

-- Drop existing super admin policies if they exist
DO $$
BEGIN
  DROP POLICY IF EXISTS "Super admins have full access to schools" ON schools;
  DROP POLICY IF EXISTS "Super admins can view all users" ON users;
  DROP POLICY IF EXISTS "Super admins can manage all users" ON users;
  DROP POLICY IF EXISTS "Super admins have full access to classes" ON classes;
  DROP POLICY IF EXISTS "Super admins have full access to subjects" ON subjects;
  DROP POLICY IF EXISTS "Super admins have full access to grades" ON grades;
  DROP POLICY IF EXISTS "Super admins have full access to attendances" ON attendances;
  DROP POLICY IF EXISTS "Super admins have full access to assignments" ON assignments;
  DROP POLICY IF EXISTS "Super admins have full access to messages" ON messages;
  DROP POLICY IF EXISTS "Super admins have full access to school_years" ON school_years;
  DROP POLICY IF EXISTS "Super admins have full access to class_enrollments" ON class_enrollments;
  DROP POLICY IF EXISTS "Super admins have full access to report_cards" ON report_cards;
  DROP POLICY IF EXISTS "Super admins have full access to school_settings" ON school_settings;
  DROP POLICY IF EXISTS "Super admins have full access to default_subjects" ON default_subjects;
  DROP POLICY IF EXISTS "Super admins have full access to announcements" ON announcements;
  DROP POLICY IF EXISTS "Super admins have full access to notifications" ON notifications;
END $$;

-- Create super admin policies for schools table
CREATE POLICY "Super admins have full access to schools"
  ON schools FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for users table
CREATE POLICY "Super admins can view all users"
  ON users FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role = 'super_admin'
    )
  );

CREATE POLICY "Super admins can manage all users"
  ON users FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role = 'super_admin'
    )
  );

-- Create super admin policies for classes table
CREATE POLICY "Super admins have full access to classes"
  ON classes FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for subjects table
CREATE POLICY "Super admins have full access to subjects"
  ON subjects FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for grades table
CREATE POLICY "Super admins have full access to grades"
  ON grades FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for attendances table
CREATE POLICY "Super admins have full access to attendances"
  ON attendances FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for assignments table
CREATE POLICY "Super admins have full access to assignments"
  ON assignments FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for messages table
CREATE POLICY "Super admins have full access to messages"
  ON messages FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for school_years table
CREATE POLICY "Super admins have full access to school_years"
  ON school_years FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for class_enrollments table
CREATE POLICY "Super admins have full access to class_enrollments"
  ON class_enrollments FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for report_cards table
CREATE POLICY "Super admins have full access to report_cards"
  ON report_cards FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for school_settings table
CREATE POLICY "Super admins have full access to school_settings"
  ON school_settings FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for default_subjects table
CREATE POLICY "Super admins have full access to default_subjects"
  ON default_subjects FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for announcements table
CREATE POLICY "Super admins have full access to announcements"
  ON announcements FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );

-- Create super admin policies for notifications table
CREATE POLICY "Super admins have full access to notifications"
  ON notifications FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'super_admin'
    )
  );
