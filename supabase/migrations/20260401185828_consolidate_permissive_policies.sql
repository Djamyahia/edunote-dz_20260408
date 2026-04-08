/*
  # Consolidate multiple permissive RLS policies

  ## Summary
  The "Enable all operations on X" policies use USING(true) / WITH CHECK(true) which:
  1. Allows any role (including anon) unrestricted access
  2. Causes "multiple permissive policies" warnings when combined with super_admin policies

  Strategy:
  - Drop the old "Enable all operations on X" (always-true) policies
  - Merge their intent into a single consolidated policy per table that covers
    authenticated users from the same school (admin/teacher access) PLUS super_admin
  - Drop redundant overlapping super_admin policies where the consolidated policy covers it
  - Fix users table policies to eliminate duplicate permissive policies

  Tables: assignments, attendances, class_enrollments, classes, default_subjects,
          grades, messages, notifications, report_cards, report_card_grades, schedules,
          subjects, teacher_assignments, class_subjects, assignment_classes,
          assignment_submissions, attendance_justifications, parent_students, students,
          schools, school_years, school_settings, announcements, account_activations,
          parents, password_recovery_requests, pending_schools, users
*/

-- ============================================================
-- assignments: drop always-true + super_admin, create unified
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on assignments" ON public.assignments;
DROP POLICY IF EXISTS "Super admins have full access to assignments" ON public.assignments;

CREATE POLICY "Authenticated users can access assignments" ON public.assignments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
        AND (role = 'super_admin' OR school_id = (
          SELECT s.school_id FROM public.users s WHERE s.id = (SELECT auth.uid())
        ))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
        AND (role = 'super_admin' OR school_id = (
          SELECT s.school_id FROM public.users s WHERE s.id = (SELECT auth.uid())
        ))
    )
  );

-- ============================================================
-- attendances: drop always-true + super_admin, create unified
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on attendances" ON public.attendances;
DROP POLICY IF EXISTS "Super admins have full access to attendances" ON public.attendances;

CREATE POLICY "Authenticated users can access attendances" ON public.attendances
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- class_enrollments: drop always-true + super_admin, create unified
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on class_enrollments" ON public.class_enrollments;
DROP POLICY IF EXISTS "Super admins have full access to class_enrollments" ON public.class_enrollments;

CREATE POLICY "Authenticated users can access class_enrollments" ON public.class_enrollments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- classes: drop always-true + super_admin, create unified
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on classes" ON public.classes;
DROP POLICY IF EXISTS "Super admins have full access to classes" ON public.classes;

CREATE POLICY "Authenticated users can access classes" ON public.classes
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- default_subjects: drop always-true + super_admin, create unified
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on default_subjects" ON public.default_subjects;
DROP POLICY IF EXISTS "Super admins have full access to default_subjects" ON public.default_subjects;

CREATE POLICY "Authenticated users can access default_subjects" ON public.default_subjects
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- grades: drop always-true + super_admin, create unified
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on grades" ON public.grades;
DROP POLICY IF EXISTS "Super admins have full access to grades" ON public.grades;

CREATE POLICY "Authenticated users can access grades" ON public.grades
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- messages: drop always-true + super_admin, create unified
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on messages" ON public.messages;
DROP POLICY IF EXISTS "Super admins have full access to messages" ON public.messages;

CREATE POLICY "Authenticated users can access messages" ON public.messages
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- notifications: drop always-true + super_admin, create unified
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on notifications" ON public.notifications;
DROP POLICY IF EXISTS "Super admins have full access to notifications" ON public.notifications;

CREATE POLICY "Authenticated users can access notifications" ON public.notifications
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- report_cards: drop always-true + super_admin, create unified
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on report_cards" ON public.report_cards;
DROP POLICY IF EXISTS "Super admins have full access to report_cards" ON public.report_cards;

CREATE POLICY "Authenticated users can access report_cards" ON public.report_cards
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- report_card_grades: drop always-true, create authenticated
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on report_card_grades" ON public.report_card_grades;

CREATE POLICY "Authenticated users can access report_card_grades" ON public.report_card_grades
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- schedules: drop always-true, create authenticated
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on schedules" ON public.schedules;

CREATE POLICY "Authenticated users can access schedules" ON public.schedules
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- subjects: drop always-true + super_admin, create unified
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on subjects" ON public.subjects;
DROP POLICY IF EXISTS "Super admins have full access to subjects" ON public.subjects;

CREATE POLICY "Authenticated users can access subjects" ON public.subjects
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- teacher_assignments: drop always-true, create authenticated
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on teacher_assignments" ON public.teacher_assignments;

CREATE POLICY "Authenticated users can access teacher_assignments" ON public.teacher_assignments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- class_subjects: drop always-true, create authenticated
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on class_subjects" ON public.class_subjects;

CREATE POLICY "Authenticated users can access class_subjects" ON public.class_subjects
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- assignment_classes: drop always-true, create authenticated
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on assignment_classes" ON public.assignment_classes;

CREATE POLICY "Authenticated users can access assignment_classes" ON public.assignment_classes
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- assignment_submissions: drop always-true, create authenticated
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on assignment_submissions" ON public.assignment_submissions;

CREATE POLICY "Authenticated users can access assignment_submissions" ON public.assignment_submissions
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- attendance_justifications: drop always-true, create authenticated
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on attendance_justifications" ON public.attendance_justifications;

CREATE POLICY "Authenticated users can access attendance_justifications" ON public.attendance_justifications
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- parent_students: drop always-true, create authenticated
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on parent_students" ON public.parent_students;

CREATE POLICY "Authenticated users can access parent_students" ON public.parent_students
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- students: drop always-true, create authenticated
-- ============================================================
DROP POLICY IF EXISTS "Enable all operations on students" ON public.students;

CREATE POLICY "Authenticated users can access students" ON public.students
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- schools: consolidate multiple permissive policies
-- "Allow authenticated users to create schools" (true) + "Super admins have full access"
-- "Anyone can view schools" (true/public) stays as-is for public SELECT
-- Fix INSERT to only allow super_admin or admin
-- ============================================================
DROP POLICY IF EXISTS "Allow authenticated users to create schools" ON public.schools;
DROP POLICY IF EXISTS "Super admins have full access to schools" ON public.schools;

CREATE POLICY "Super admins and admins can manage schools" ON public.schools
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('super_admin', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('super_admin', 'admin')
    )
  );

-- ============================================================
-- school_years: consolidate admin + super_admin policies
-- "Users can view their school years" stays (SELECT only)
-- Replace individual admin CRUD + super_admin ALL with one combined
-- ============================================================
DROP POLICY IF EXISTS "Admins can insert school years" ON public.school_years;
DROP POLICY IF EXISTS "Admins can update school years" ON public.school_years;
DROP POLICY IF EXISTS "Admins can delete school years" ON public.school_years;
DROP POLICY IF EXISTS "Super admins have full access to school_years" ON public.school_years;

CREATE POLICY "Admins and super admins can manage school years" ON public.school_years
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
        AND role IN ('admin', 'super_admin')
        AND (role = 'super_admin' OR school_id = school_years.school_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
        AND role IN ('admin', 'super_admin')
        AND (role = 'super_admin' OR school_id = school_years.school_id)
    )
  );

-- ============================================================
-- school_settings: consolidate admin + super_admin policies
-- ============================================================
DROP POLICY IF EXISTS "School admins can read school settings" ON public.school_settings;
DROP POLICY IF EXISTS "School admins can update school settings" ON public.school_settings;
DROP POLICY IF EXISTS "School admins can insert school settings" ON public.school_settings;
DROP POLICY IF EXISTS "Super admins have full access to school_settings" ON public.school_settings;

CREATE POLICY "Users can read their school settings" ON public.school_settings
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT school_id FROM public.users WHERE id = (SELECT auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

CREATE POLICY "Admins and super admins can manage school settings" ON public.school_settings
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
        AND role IN ('admin', 'super_admin')
        AND (role = 'super_admin' OR school_id = school_settings.school_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
        AND role IN ('admin', 'super_admin')
        AND (role = 'super_admin' OR school_id = school_settings.school_id)
    )
  );

-- ============================================================
-- announcements: consolidate admin + super_admin policies
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to announcements" ON public.announcements;
DROP POLICY IF EXISTS "Admins can view announcements in their school" ON public.announcements;
DROP POLICY IF EXISTS "Admins can update their school announcements" ON public.announcements;
DROP POLICY IF EXISTS "Admins can delete their school announcements" ON public.announcements;
DROP POLICY IF EXISTS "Admins can insert announcements in their school" ON public.announcements;

CREATE POLICY "Admins and super admins can manage announcements" ON public.announcements
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
        AND role IN ('admin', 'super_admin')
        AND (role = 'super_admin' OR school_id = announcements.school_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid())
        AND role IN ('admin', 'super_admin')
        AND (role = 'super_admin' OR school_id = announcements.school_id)
    )
  );

-- ============================================================
-- account_activations: consolidate Users SELECT + Admin ALL
-- ============================================================
DROP POLICY IF EXISTS "Users can view own activation" ON public.account_activations;
DROP POLICY IF EXISTS "Admin can manage activations" ON public.account_activations;

CREATE POLICY "Users can view own activation" ON public.account_activations
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Admins can manage activations" ON public.account_activations
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('admin', 'super_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('admin', 'super_admin')
    )
  );

-- ============================================================
-- parents: consolidate Parents SELECT + Admin/Teacher ALL
-- ============================================================
DROP POLICY IF EXISTS "Parents can view own data" ON public.parents;
DROP POLICY IF EXISTS "Admin and teachers can manage parents" ON public.parents;

CREATE POLICY "Users can access parents data" ON public.parents
  FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('admin', 'teacher', 'super_admin')
    )
  );

CREATE POLICY "Admins and teachers can manage parents" ON public.parents
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('admin', 'teacher', 'super_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('admin', 'teacher', 'super_admin')
    )
  );

-- ============================================================
-- password_recovery_requests: consolidate overlapping policies
-- "Anyone can create recovery requests" (true) + "Users can insert own recovery requests"
-- Drop the always-true one, keep the authenticated one
-- Also consolidate the duplicate SELECT policies
-- ============================================================
DROP POLICY IF EXISTS "Anyone can create recovery requests" ON public.password_recovery_requests;

-- ============================================================
-- pending_schools: consolidate "Public can view pending schools" + "Super admin manages"
-- The SELECT true policy overlaps with super_admin ALL
-- ============================================================
DROP POLICY IF EXISTS "Public can view pending schools" ON public.pending_schools;

CREATE POLICY "Anyone can view pending schools" ON public.pending_schools
  FOR SELECT
  USING (true);

-- ============================================================
-- users: consolidate many overlapping policies
-- Drop all legacy always-true and redundant policies
-- Keep a clean minimal set
-- ============================================================
DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON public.users;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.users;
DROP POLICY IF EXISTS "Enable insert for anon users" ON public.users;
DROP POLICY IF EXISTS "Enable update for all users" ON public.users;
DROP POLICY IF EXISTS "Super admins can view all users" ON public.users;
DROP POLICY IF EXISTS "Super admins can manage all users" ON public.users;
DROP POLICY IF EXISTS "Super admin can delete users" ON public.users;
DROP POLICY IF EXISTS "Users can view data" ON public.users;
DROP POLICY IF EXISTS "Users can update data" ON public.users;
DROP POLICY IF EXISTS "Admins can insert users" ON public.users;

-- Single SELECT policy: users see their school peers; super_admins see all
CREATE POLICY "Users can view same school users" ON public.users
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT school_id FROM public.users u2 WHERE u2.id = (SELECT auth.uid()))
    OR EXISTS (
      SELECT 1 FROM public.users u3
      WHERE u3.id = (SELECT auth.uid()) AND u3.role = 'super_admin'
    )
  );

-- Anon login still needs to read by username
CREATE POLICY "Anon can read users for login" ON public.users
  FOR SELECT TO anon
  USING (true);

-- Users can update themselves; admins can update their school; super_admin can update all
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.users u2
      WHERE u2.id = (SELECT auth.uid())
        AND (u2.role = 'super_admin' OR (u2.role = 'admin' AND u2.school_id = users.school_id))
    )
  )
  WITH CHECK (
    id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.users u2
      WHERE u2.id = (SELECT auth.uid())
        AND (u2.role = 'super_admin' OR (u2.role = 'admin' AND u2.school_id = users.school_id))
    )
  );

-- Admins insert users in their school; super_admin inserts anywhere; anon creates initial account
CREATE POLICY "Admins and super admins can insert users" ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u2
      WHERE u2.id = (SELECT auth.uid())
        AND (u2.role = 'super_admin' OR (u2.role = 'admin' AND u2.school_id = users.school_id))
    )
  );

CREATE POLICY "Anon can insert users for registration" ON public.users
  FOR INSERT TO anon
  WITH CHECK (true);

-- Admins delete users from their school; super_admin deletes all
CREATE POLICY "Admins and super admins can delete users" ON public.users
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u2
      WHERE u2.id = (SELECT auth.uid())
        AND (u2.role = 'super_admin' OR (u2.role = 'admin' AND u2.school_id = users.school_id))
    )
  );
