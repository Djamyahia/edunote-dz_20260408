/*
  # Fix RLS policies to use (select auth.uid()) for initialization plan performance

  ## Summary
  Replaces all `auth.uid()` calls in RLS policy USING/WITH CHECK clauses with
  `(select auth.uid())` so Postgres evaluates the expression once per statement
  rather than once per row. This significantly improves query performance at scale.

  ## Tables affected
  - public.users
  - public.schools
  - public.school_years
  - public.school_settings
  - public.classes
  - public.subjects
  - public.grades
  - public.attendances
  - public.assignments
  - public.messages
  - public.notifications
  - public.announcements
  - public.announcement_reads
  - public.message_replies
  - public.report_cards
  - public.default_subjects
  - public.class_enrollments
  - public.parents
  - public.account_activations
  - public.subject_appreciations
  - public.password_recovery_requests
  - public.pending_schools
*/

-- ============================================================
-- public.users
-- ============================================================
DROP POLICY IF EXISTS "Users can view data" ON public.users;
DROP POLICY IF EXISTS "Users can update data" ON public.users;
DROP POLICY IF EXISTS "Admins can insert users" ON public.users;
DROP POLICY IF EXISTS "Super admins can view all users" ON public.users;
DROP POLICY IF EXISTS "Super admins can manage all users" ON public.users;
DROP POLICY IF EXISTS "Super admin can delete users" ON public.users;

CREATE POLICY "Users can view data" ON public.users
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT school_id FROM public.users WHERE id = (SELECT auth.uid()))
    OR id = (SELECT auth.uid())
  );

CREATE POLICY "Users can update data" ON public.users
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "Admins can insert users" ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin'
    )
  );

CREATE POLICY "Super admins can view all users" ON public.users
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

CREATE POLICY "Super admins can manage all users" ON public.users
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

CREATE POLICY "Super admin can delete users" ON public.users
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.schools
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to schools" ON public.schools;

CREATE POLICY "Super admins have full access to schools" ON public.schools
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.school_years
-- ============================================================
DROP POLICY IF EXISTS "Users can view their school years" ON public.school_years;
DROP POLICY IF EXISTS "Admins can insert school years" ON public.school_years;
DROP POLICY IF EXISTS "Admins can update school years" ON public.school_years;
DROP POLICY IF EXISTS "Admins can delete school years" ON public.school_years;
DROP POLICY IF EXISTS "Super admins have full access to school_years" ON public.school_years;

CREATE POLICY "Users can view their school years" ON public.school_years
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT school_id FROM public.users WHERE id = (SELECT auth.uid()))
  );

CREATE POLICY "Admins can insert school years" ON public.school_years
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin' AND school_id = school_years.school_id
    )
  );

CREATE POLICY "Admins can update school years" ON public.school_years
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin' AND school_id = school_years.school_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin' AND school_id = school_years.school_id
    )
  );

CREATE POLICY "Admins can delete school years" ON public.school_years
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin' AND school_id = school_years.school_id
    )
  );

CREATE POLICY "Super admins have full access to school_years" ON public.school_years
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.school_settings
-- ============================================================
DROP POLICY IF EXISTS "School admins can read school settings" ON public.school_settings;
DROP POLICY IF EXISTS "School admins can update school settings" ON public.school_settings;
DROP POLICY IF EXISTS "School admins can insert school settings" ON public.school_settings;
DROP POLICY IF EXISTS "Super admins have full access to school_settings" ON public.school_settings;

CREATE POLICY "School admins can read school settings" ON public.school_settings
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT school_id FROM public.users WHERE id = (SELECT auth.uid()))
  );

CREATE POLICY "School admins can update school settings" ON public.school_settings
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin' AND school_id = school_settings.school_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin' AND school_id = school_settings.school_id
    )
  );

CREATE POLICY "School admins can insert school settings" ON public.school_settings
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin' AND school_id = school_settings.school_id
    )
  );

CREATE POLICY "Super admins have full access to school_settings" ON public.school_settings
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.classes
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to classes" ON public.classes;

CREATE POLICY "Super admins have full access to classes" ON public.classes
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.subjects
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to subjects" ON public.subjects;

CREATE POLICY "Super admins have full access to subjects" ON public.subjects
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.grades
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to grades" ON public.grades;

CREATE POLICY "Super admins have full access to grades" ON public.grades
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.attendances
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to attendances" ON public.attendances;

CREATE POLICY "Super admins have full access to attendances" ON public.attendances
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.assignments
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to assignments" ON public.assignments;

CREATE POLICY "Super admins have full access to assignments" ON public.assignments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.messages
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to messages" ON public.messages;

CREATE POLICY "Super admins have full access to messages" ON public.messages
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.notifications
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to notifications" ON public.notifications;

CREATE POLICY "Super admins have full access to notifications" ON public.notifications
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.announcements
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to announcements" ON public.announcements;
DROP POLICY IF EXISTS "Users can view published announcements targeted at them" ON public.announcements;
DROP POLICY IF EXISTS "Admins can view announcements in their school" ON public.announcements;
DROP POLICY IF EXISTS "Admins can update their school announcements" ON public.announcements;
DROP POLICY IF EXISTS "Admins can delete their school announcements" ON public.announcements;
DROP POLICY IF EXISTS "Admins can insert announcements in their school" ON public.announcements;

CREATE POLICY "Super admins have full access to announcements" ON public.announcements
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

CREATE POLICY "Users can view published announcements targeted at them" ON public.announcements
  FOR SELECT TO authenticated
  USING (
    published = true AND EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = (SELECT auth.uid())
        AND u.school_id = announcements.school_id
        AND u.role = ANY(announcements.target_audience)
        AND (
          announcements.target_class_id IS NULL
          OR EXISTS (
            SELECT 1 FROM public.class_enrollments
            WHERE student_id = (SELECT auth.uid()) AND class_id = announcements.target_class_id
          )
          OR EXISTS (
            SELECT 1 FROM public.parent_students ps
            JOIN public.class_enrollments ce ON ce.student_id = ps.student_id
            WHERE ps.parent_id = (SELECT auth.uid()) AND ce.class_id = announcements.target_class_id
          )
          OR u.role = ANY(ARRAY['admin','teacher'])
        )
    )
  );

CREATE POLICY "Admins can view announcements in their school" ON public.announcements
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND school_id = announcements.school_id AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update their school announcements" ON public.announcements
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND school_id = announcements.school_id AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND school_id = announcements.school_id AND role = 'admin'
    )
  );

CREATE POLICY "Admins can delete their school announcements" ON public.announcements
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND school_id = announcements.school_id AND role = 'admin'
    )
  );

CREATE POLICY "Admins can insert announcements in their school" ON public.announcements
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND school_id = announcements.school_id AND role = 'admin'
    )
  );

-- ============================================================
-- public.announcement_reads
-- ============================================================
DROP POLICY IF EXISTS "Users can manage their announcement reads" ON public.announcement_reads;

CREATE POLICY "Users can manage their announcement reads" ON public.announcement_reads
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ============================================================
-- public.message_replies
-- ============================================================
DROP POLICY IF EXISTS "Users can view replies to their messages" ON public.message_replies;
DROP POLICY IF EXISTS "Users can reply to messages" ON public.message_replies;

CREATE POLICY "Users can view replies to their messages" ON public.message_replies
  FOR SELECT TO authenticated
  USING (
    sender_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.messages m
      WHERE m.id = message_replies.message_id
        AND (m.sender_id = (SELECT auth.uid()) OR m.recipient_id = (SELECT auth.uid()))
    )
  );

CREATE POLICY "Users can reply to messages" ON public.message_replies
  FOR INSERT TO authenticated
  WITH CHECK (sender_id = (SELECT auth.uid()));

-- ============================================================
-- public.report_cards
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to report_cards" ON public.report_cards;

CREATE POLICY "Super admins have full access to report_cards" ON public.report_cards
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.default_subjects
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to default_subjects" ON public.default_subjects;

CREATE POLICY "Super admins have full access to default_subjects" ON public.default_subjects
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.class_enrollments
-- ============================================================
DROP POLICY IF EXISTS "Super admins have full access to class_enrollments" ON public.class_enrollments;

CREATE POLICY "Super admins have full access to class_enrollments" ON public.class_enrollments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

-- ============================================================
-- public.parents (id = auth.uid())
-- ============================================================
DROP POLICY IF EXISTS "Parents can view own data" ON public.parents;
DROP POLICY IF EXISTS "Admin and teachers can manage parents" ON public.parents;

CREATE POLICY "Parents can view own data" ON public.parents
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));

CREATE POLICY "Admin and teachers can manage parents" ON public.parents
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('admin', 'teacher')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('admin', 'teacher')
    )
  );

-- ============================================================
-- public.account_activations
-- ============================================================
DROP POLICY IF EXISTS "Users can view own activation" ON public.account_activations;
DROP POLICY IF EXISTS "Admin can manage activations" ON public.account_activations;

CREATE POLICY "Users can view own activation" ON public.account_activations
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Admin can manage activations" ON public.account_activations
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin'
    )
  );

-- ============================================================
-- public.subject_appreciations
-- ============================================================
DROP POLICY IF EXISTS "Teachers can insert subject appreciations" ON public.subject_appreciations;
DROP POLICY IF EXISTS "Teachers can update subject appreciations" ON public.subject_appreciations;
DROP POLICY IF EXISTS "Teachers can delete subject appreciations" ON public.subject_appreciations;

CREATE POLICY "Teachers can insert subject appreciations" ON public.subject_appreciations
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('teacher', 'admin')
    )
  );

CREATE POLICY "Teachers can update subject appreciations" ON public.subject_appreciations
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('teacher', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('teacher', 'admin')
    )
  );

CREATE POLICY "Teachers can delete subject appreciations" ON public.subject_appreciations
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role IN ('teacher', 'admin')
    )
  );

-- ============================================================
-- public.password_recovery_requests
-- ============================================================
DROP POLICY IF EXISTS "Users can view own recovery requests" ON public.password_recovery_requests;
DROP POLICY IF EXISTS "Users can insert own recovery requests" ON public.password_recovery_requests;
DROP POLICY IF EXISTS "Admins can view recovery requests for their school" ON public.password_recovery_requests;
DROP POLICY IF EXISTS "Admins can view all recovery requests in their school" ON public.password_recovery_requests;
DROP POLICY IF EXISTS "Admins can update recovery requests for their school" ON public.password_recovery_requests;
DROP POLICY IF EXISTS "Admins can update recovery requests in their school" ON public.password_recovery_requests;

CREATE POLICY "Users can view own recovery requests" ON public.password_recovery_requests
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can insert own recovery requests" ON public.password_recovery_requests
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Admins can view recovery requests for their school" ON public.password_recovery_requests
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin' AND school_id = password_recovery_requests.school_id
    )
  );

CREATE POLICY "Admins can update recovery requests for their school" ON public.password_recovery_requests
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin' AND school_id = password_recovery_requests.school_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'admin' AND school_id = password_recovery_requests.school_id
    )
  );

-- ============================================================
-- public.pending_schools
-- ============================================================
DROP POLICY IF EXISTS "Super admin manages pending schools" ON public.pending_schools;

CREATE POLICY "Super admin manages pending schools" ON public.pending_schools
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );
