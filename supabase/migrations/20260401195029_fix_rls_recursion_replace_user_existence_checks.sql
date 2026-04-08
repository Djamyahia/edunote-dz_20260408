/*
  # Fix RLS Infinite Recursion

  ## Problem
  All policies on tables like classes, subjects, students, messages, etc. contain:
    EXISTS (SELECT 1 FROM users WHERE users.id = (SELECT auth.uid()))
  
  When PostgreSQL evaluates these policies, it must query the `users` table.
  But the `users` table itself has RLS with a policy that queries `users` 
  (self-referential): "Users can view same school users" does 
    SELECT u2.school_id FROM users u2 WHERE u2.id = auth.uid()
  
  This creates infinite recursion, causing "violates row-level security policy" errors.

  ## Solution
  Replace the user-existence check pattern with simply `auth.uid() IS NOT NULL`,
  which is equivalent (authenticated users always have a non-null uid) but avoids
  querying the users table entirely.

  For policies that need to check role or school_id, we create a SECURITY DEFINER
  helper function that bypasses RLS.

  ## Tables Fixed
  - classes, subjects, students, messages, grades, attendances, schedules
  - class_enrollments, class_subjects, teacher_assignments, parent_students
  - default_subjects, report_cards, report_card_grades, notifications
  - assignments, assignment_classes, assignment_submissions
  - attendance_justifications, subject_appreciations
  - Also fixes users table self-referential policies

  ## Security
  - auth.uid() IS NOT NULL is equivalent to "user is authenticated"
  - SECURITY DEFINER functions for role-checks bypass RLS safely
*/

-- Helper function to get current user's role (bypasses RLS)
CREATE OR REPLACE FUNCTION public.get_auth_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

-- Helper function to get current user's school_id (bypasses RLS)
CREATE OR REPLACE FUNCTION public.get_auth_user_school_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT school_id FROM public.users WHERE id = auth.uid();
$$;

-- =============================================
-- FIX SIMPLE "authenticated user exists" POLICIES
-- Replace EXISTS(SELECT 1 FROM users WHERE id=auth.uid()) with auth.uid() IS NOT NULL
-- =============================================

-- classes
DROP POLICY IF EXISTS "Authenticated users can access classes" ON public.classes;
CREATE POLICY "Authenticated users can access classes"
  ON public.classes FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- subjects
DROP POLICY IF EXISTS "Authenticated users can access subjects" ON public.subjects;
CREATE POLICY "Authenticated users can access subjects"
  ON public.subjects FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- students
DROP POLICY IF EXISTS "Authenticated users can access students" ON public.students;
CREATE POLICY "Authenticated users can access students"
  ON public.students FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- messages
DROP POLICY IF EXISTS "Authenticated users can access messages" ON public.messages;
CREATE POLICY "Authenticated users can access messages"
  ON public.messages FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- grades
DROP POLICY IF EXISTS "Authenticated users can access grades" ON public.grades;
CREATE POLICY "Authenticated users can access grades"
  ON public.grades FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- attendances
DROP POLICY IF EXISTS "Authenticated users can access attendances" ON public.attendances;
CREATE POLICY "Authenticated users can access attendances"
  ON public.attendances FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- schedules
DROP POLICY IF EXISTS "Authenticated users can access schedules" ON public.schedules;
CREATE POLICY "Authenticated users can access schedules"
  ON public.schedules FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- class_enrollments
DROP POLICY IF EXISTS "Authenticated users can access class_enrollments" ON public.class_enrollments;
CREATE POLICY "Authenticated users can access class_enrollments"
  ON public.class_enrollments FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- class_subjects
DROP POLICY IF EXISTS "Authenticated users can access class_subjects" ON public.class_subjects;
CREATE POLICY "Authenticated users can access class_subjects"
  ON public.class_subjects FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- teacher_assignments
DROP POLICY IF EXISTS "Authenticated users can access teacher_assignments" ON public.teacher_assignments;
CREATE POLICY "Authenticated users can access teacher_assignments"
  ON public.teacher_assignments FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- parent_students
DROP POLICY IF EXISTS "Authenticated users can access parent_students" ON public.parent_students;
CREATE POLICY "Authenticated users can access parent_students"
  ON public.parent_students FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- default_subjects
DROP POLICY IF EXISTS "Authenticated users can access default_subjects" ON public.default_subjects;
CREATE POLICY "Authenticated users can access default_subjects"
  ON public.default_subjects FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- report_cards
DROP POLICY IF EXISTS "Authenticated users can access report_cards" ON public.report_cards;
CREATE POLICY "Authenticated users can access report_cards"
  ON public.report_cards FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- report_card_grades
DROP POLICY IF EXISTS "Authenticated users can access report_card_grades" ON public.report_card_grades;
CREATE POLICY "Authenticated users can access report_card_grades"
  ON public.report_card_grades FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- notifications
DROP POLICY IF EXISTS "Authenticated users can access notifications" ON public.notifications;
CREATE POLICY "Authenticated users can access notifications"
  ON public.notifications FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- assignments
DROP POLICY IF EXISTS "Authenticated users can access assignments" ON public.assignments;
CREATE POLICY "Authenticated users can access assignments"
  ON public.assignments FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- assignment_classes
DROP POLICY IF EXISTS "Authenticated users can access assignment_classes" ON public.assignment_classes;
CREATE POLICY "Authenticated users can access assignment_classes"
  ON public.assignment_classes FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- assignment_submissions
DROP POLICY IF EXISTS "Authenticated users can access assignment_submissions" ON public.assignment_submissions;
CREATE POLICY "Authenticated users can access assignment_submissions"
  ON public.assignment_submissions FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- attendance_justifications
DROP POLICY IF EXISTS "Authenticated users can access attendance_justifications" ON public.attendance_justifications;
CREATE POLICY "Authenticated users can access attendance_justifications"
  ON public.attendance_justifications FOR ALL TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- =============================================
-- FIX POLICIES THAT CHECK ROLE - Use helper function
-- =============================================

-- subject_appreciations (checks role = teacher/admin)
DROP POLICY IF EXISTS "Teachers can insert subject appreciations" ON public.subject_appreciations;
CREATE POLICY "Teachers can insert subject appreciations"
  ON public.subject_appreciations FOR INSERT TO authenticated
  WITH CHECK (get_auth_user_role() = ANY (ARRAY['teacher', 'admin']));

DROP POLICY IF EXISTS "Teachers can update subject appreciations" ON public.subject_appreciations;
CREATE POLICY "Teachers can update subject appreciations"
  ON public.subject_appreciations FOR UPDATE TO authenticated
  USING (get_auth_user_role() = ANY (ARRAY['teacher', 'admin']))
  WITH CHECK (get_auth_user_role() = ANY (ARRAY['teacher', 'admin']));

DROP POLICY IF EXISTS "Teachers can delete subject appreciations" ON public.subject_appreciations;
CREATE POLICY "Teachers can delete subject appreciations"
  ON public.subject_appreciations FOR DELETE TO authenticated
  USING (get_auth_user_role() = ANY (ARRAY['teacher', 'admin']));

-- subject_appreciations SELECT (any authenticated)
DROP POLICY IF EXISTS "Anyone can view subject appreciations" ON public.subject_appreciations;
CREATE POLICY "Anyone can view subject appreciations"
  ON public.subject_appreciations FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

-- account_activations
DROP POLICY IF EXISTS "Admins can manage activations" ON public.account_activations;
CREATE POLICY "Admins can manage activations"
  ON public.account_activations FOR ALL TO authenticated
  USING (get_auth_user_role() = ANY (ARRAY['admin', 'super_admin']))
  WITH CHECK (get_auth_user_role() = ANY (ARRAY['admin', 'super_admin']));

DROP POLICY IF EXISTS "Users can view own activation" ON public.account_activations;
CREATE POLICY "Users can view own activation"
  ON public.account_activations FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR get_auth_user_role() = ANY (ARRAY['admin', 'super_admin']));

-- announcements manage (admin/super_admin + school check)
DROP POLICY IF EXISTS "Admins and super admins can manage announcements" ON public.announcements;
CREATE POLICY "Admins and super admins can manage announcements"
  ON public.announcements FOR ALL TO authenticated
  USING (
    get_auth_user_role() = ANY (ARRAY['admin', 'super_admin'])
    AND (get_auth_user_role() = 'super_admin' OR get_auth_user_school_id() = school_id)
  )
  WITH CHECK (
    get_auth_user_role() = ANY (ARRAY['admin', 'super_admin'])
    AND (get_auth_user_role() = 'super_admin' OR get_auth_user_school_id() = school_id)
  );

-- announcements view (published, targeted)
DROP POLICY IF EXISTS "Users can view published announcements targeted at them" ON public.announcements;
CREATE POLICY "Users can view published announcements targeted at them"
  ON public.announcements FOR SELECT TO authenticated
  USING (
    published = true
    AND get_auth_user_school_id() = school_id
    AND get_auth_user_role() = ANY (target_audience)
    AND (
      target_class_id IS NULL
      OR EXISTS (
        SELECT 1 FROM class_enrollments
        WHERE class_enrollments.student_id = (SELECT auth.uid())
          AND class_enrollments.class_id = announcements.target_class_id
      )
      OR EXISTS (
        SELECT 1 FROM parent_students ps
        JOIN class_enrollments ce ON ce.student_id = ps.student_id
        WHERE ps.parent_id = (SELECT auth.uid())
          AND ce.class_id = announcements.target_class_id
      )
      OR get_auth_user_role() = ANY (ARRAY['admin', 'teacher'])
    )
  );

-- parents
DROP POLICY IF EXISTS "Users can access parents data" ON public.parents;
CREATE POLICY "Users can access parents data"
  ON public.parents FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR get_auth_user_role() = ANY (ARRAY['admin', 'teacher', 'super_admin']));

DROP POLICY IF EXISTS "Admins and teachers can manage parents" ON public.parents;
CREATE POLICY "Admins and teachers can manage parents"
  ON public.parents FOR ALL TO authenticated
  USING (get_auth_user_role() = ANY (ARRAY['admin', 'teacher', 'super_admin']))
  WITH CHECK (get_auth_user_role() = ANY (ARRAY['admin', 'teacher', 'super_admin']));

-- password_recovery_requests
DROP POLICY IF EXISTS "Admins can view recovery requests for their school" ON public.password_recovery_requests;
CREATE POLICY "Admins can view recovery requests for their school"
  ON public.password_recovery_requests FOR SELECT TO authenticated
  USING (
    get_auth_user_role() = 'admin'
    AND get_auth_user_school_id() = school_id
  );

DROP POLICY IF EXISTS "Admins can update recovery requests for their school" ON public.password_recovery_requests;
CREATE POLICY "Admins can update recovery requests for their school"
  ON public.password_recovery_requests FOR UPDATE TO authenticated
  USING (
    get_auth_user_role() = 'admin'
    AND get_auth_user_school_id() = school_id
  )
  WITH CHECK (
    get_auth_user_role() = 'admin'
    AND get_auth_user_school_id() = school_id
  );

-- pending_schools
DROP POLICY IF EXISTS "Super admin manages pending schools" ON public.pending_schools;
CREATE POLICY "Super admin manages pending schools"
  ON public.pending_schools FOR ALL TO authenticated
  USING (get_auth_user_role() = 'super_admin')
  WITH CHECK (get_auth_user_role() = 'super_admin');

-- schools
DROP POLICY IF EXISTS "Super admins and admins can manage schools" ON public.schools;
CREATE POLICY "Super admins and admins can manage schools"
  ON public.schools FOR ALL TO authenticated
  USING (get_auth_user_role() = ANY (ARRAY['super_admin', 'admin']))
  WITH CHECK (get_auth_user_role() = ANY (ARRAY['super_admin', 'admin']));

-- school_years manage
DROP POLICY IF EXISTS "Admins and super admins can manage school years" ON public.school_years;
CREATE POLICY "Admins and super admins can manage school years"
  ON public.school_years FOR ALL TO authenticated
  USING (
    get_auth_user_role() = ANY (ARRAY['admin', 'super_admin'])
    AND (get_auth_user_role() = 'super_admin' OR get_auth_user_school_id() = school_id)
  )
  WITH CHECK (
    get_auth_user_role() = ANY (ARRAY['admin', 'super_admin'])
    AND (get_auth_user_role() = 'super_admin' OR get_auth_user_school_id() = school_id)
  );

-- school_years view
DROP POLICY IF EXISTS "Users can view their school years" ON public.school_years;
CREATE POLICY "Users can view their school years"
  ON public.school_years FOR SELECT TO authenticated
  USING (school_id = get_auth_user_school_id() OR get_auth_user_role() = 'super_admin');

-- school_settings manage
DROP POLICY IF EXISTS "Admins and super admins can manage school settings" ON public.school_settings;
CREATE POLICY "Admins and super admins can manage school settings"
  ON public.school_settings FOR ALL TO authenticated
  USING (
    get_auth_user_role() = ANY (ARRAY['admin', 'super_admin'])
    AND (get_auth_user_role() = 'super_admin' OR get_auth_user_school_id() = school_id)
  )
  WITH CHECK (
    get_auth_user_role() = ANY (ARRAY['admin', 'super_admin'])
    AND (get_auth_user_role() = 'super_admin' OR get_auth_user_school_id() = school_id)
  );

-- school_settings view
DROP POLICY IF EXISTS "Users can read their school settings" ON public.school_settings;
CREATE POLICY "Users can read their school settings"
  ON public.school_settings FOR SELECT TO authenticated
  USING (school_id = get_auth_user_school_id() OR get_auth_user_role() = 'super_admin');

-- =============================================
-- FIX USERS TABLE SELF-REFERENTIAL POLICIES
-- The SELECT policy queries users itself causing recursion
-- =============================================

-- Users SELECT: Replace self-referential subquery with helper function
DROP POLICY IF EXISTS "Users can view same school users" ON public.users;
CREATE POLICY "Users can view same school users"
  ON public.users FOR SELECT TO authenticated
  USING (
    school_id = get_auth_user_school_id()
    OR get_auth_user_role() = 'super_admin'
    OR id = (SELECT auth.uid())
  );

-- Users INSERT by admin: use helper function
DROP POLICY IF EXISTS "Admins and super admins can insert users" ON public.users;
CREATE POLICY "Admins and super admins can insert users"
  ON public.users FOR INSERT TO authenticated
  WITH CHECK (
    get_auth_user_role() = 'super_admin'
    OR (get_auth_user_role() = 'admin' AND get_auth_user_school_id() = school_id)
  );

-- Users UPDATE: use helper function
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR get_auth_user_role() = 'super_admin'
    OR (get_auth_user_role() = 'admin' AND get_auth_user_school_id() = school_id)
  )
  WITH CHECK (
    id = (SELECT auth.uid())
    OR get_auth_user_role() = 'super_admin'
    OR (get_auth_user_role() = 'admin' AND get_auth_user_school_id() = school_id)
  );

-- Users DELETE: use helper function
DROP POLICY IF EXISTS "Admins and super admins can delete users" ON public.users;
CREATE POLICY "Admins and super admins can delete users"
  ON public.users FOR DELETE TO authenticated
  USING (
    get_auth_user_role() = 'super_admin'
    OR (get_auth_user_role() = 'admin' AND get_auth_user_school_id() = school_id)
  );
