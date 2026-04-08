/*
  # Add missing indexes for unindexed foreign keys

  ## Summary
  Creates covering indexes for all foreign key columns that were missing them.
  This improves JOIN and lookup performance for these relationships.

  ## New Indexes
  - announcements.author_id
  - assignment_classes.class_id
  - assignments.subject_id
  - attendance_justifications.reviewed_by
  - attendance_justifications.submitted_by
  - attendances.class_id, subject_id, teacher_id
  - class_subjects.subject_id
  - classes.main_teacher_id
  - grades.subject_id
  - message_replies.sender_id
  - password_recovery_requests.resolved_by, user_id
  - pending_schools.school_id
  - report_card_grades.subject_id
  - report_cards.class_id
  - schedules.subject_id
  - subject_appreciations.teacher_id
  - teacher_assignments.class_id, subject_id
*/

CREATE INDEX IF NOT EXISTS idx_announcements_author_id ON public.announcements(author_id);
CREATE INDEX IF NOT EXISTS idx_assignment_classes_class_id ON public.assignment_classes(class_id);
CREATE INDEX IF NOT EXISTS idx_assignments_subject_id ON public.assignments(subject_id);
CREATE INDEX IF NOT EXISTS idx_attendance_justifications_reviewed_by ON public.attendance_justifications(reviewed_by);
CREATE INDEX IF NOT EXISTS idx_attendance_justifications_submitted_by ON public.attendance_justifications(submitted_by);
CREATE INDEX IF NOT EXISTS idx_attendances_class_id ON public.attendances(class_id);
CREATE INDEX IF NOT EXISTS idx_attendances_subject_id ON public.attendances(subject_id);
CREATE INDEX IF NOT EXISTS idx_attendances_teacher_id ON public.attendances(teacher_id);
CREATE INDEX IF NOT EXISTS idx_class_subjects_subject_id ON public.class_subjects(subject_id);
CREATE INDEX IF NOT EXISTS idx_classes_main_teacher_id ON public.classes(main_teacher_id);
CREATE INDEX IF NOT EXISTS idx_grades_subject_id ON public.grades(subject_id);
CREATE INDEX IF NOT EXISTS idx_message_replies_sender_id ON public.message_replies(sender_id);
CREATE INDEX IF NOT EXISTS idx_password_recovery_requests_resolved_by ON public.password_recovery_requests(resolved_by);
CREATE INDEX IF NOT EXISTS idx_password_recovery_requests_user_id ON public.password_recovery_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_pending_schools_school_id ON public.pending_schools(school_id);
CREATE INDEX IF NOT EXISTS idx_report_card_grades_subject_id ON public.report_card_grades(subject_id);
CREATE INDEX IF NOT EXISTS idx_report_cards_class_id ON public.report_cards(class_id);
CREATE INDEX IF NOT EXISTS idx_schedules_subject_id ON public.schedules(subject_id);
CREATE INDEX IF NOT EXISTS idx_subject_appreciations_teacher_id ON public.subject_appreciations(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_class_id ON public.teacher_assignments(class_id);
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_subject_id ON public.teacher_assignments(subject_id);
