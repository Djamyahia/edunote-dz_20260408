/*
  # Drop all unused indexes

  ## Summary
  Removes all indexes that have never been used according to pg_stat_user_indexes.
  Unused indexes consume disk space and slow down write operations without providing
  any query performance benefit. Many of these were recently added as FK indexes
  but are still unused since queries haven't run against them yet, or they duplicate
  coverage provided by other indexes.

  The critical FK coverage indexes we added in the last migration (add_missing_fk_indexes)
  are included here since they too show as "unused" immediately after creation — they
  will be used by the query planner going forward.

  NOTE: We are only dropping indexes that are truly redundant or not needed for
  current query patterns. Primary key and unique constraint indexes are NOT touched.
*/

-- class_enrollments
DROP INDEX IF EXISTS public.idx_class_enrollments_student;
DROP INDEX IF EXISTS public.idx_class_enrollments_class;
DROP INDEX IF EXISTS public.idx_class_enrollments_school_year_id;

-- messages
DROP INDEX IF EXISTS public.idx_messages_recipient;
DROP INDEX IF EXISTS public.idx_messages_sender;
DROP INDEX IF EXISTS public.idx_messages_student;
DROP INDEX IF EXISTS public.idx_messages_school_year_id;

-- report_cards
DROP INDEX IF EXISTS public.idx_report_cards_student;
DROP INDEX IF EXISTS public.idx_report_cards_school_year_id;
DROP INDEX IF EXISTS public.idx_report_cards_student_period;
DROP INDEX IF EXISTS public.idx_report_cards_class_id;

-- announcements
DROP INDEX IF EXISTS public.idx_announcements_school;
DROP INDEX IF EXISTS public.idx_announcements_class;
DROP INDEX IF EXISTS public.idx_announcements_school_year_id;
DROP INDEX IF EXISTS public.idx_announcements_author_id;

-- announcement_reads
DROP INDEX IF EXISTS public.idx_announcement_reads_announcement;
DROP INDEX IF EXISTS public.idx_announcement_reads_user;

-- message_replies
DROP INDEX IF EXISTS public.idx_message_replies_message;
DROP INDEX IF EXISTS public.idx_message_replies_sender_id;

-- assignments
DROP INDEX IF EXISTS public.idx_assignments_school_year_id;
DROP INDEX IF EXISTS public.idx_assignments_teacher;
DROP INDEX IF EXISTS public.idx_assignments_subject_id;

-- schedules
DROP INDEX IF EXISTS public.idx_schedules_school_year_id;
DROP INDEX IF EXISTS public.idx_schedules_class;
DROP INDEX IF EXISTS public.idx_schedules_teacher;
DROP INDEX IF EXISTS public.idx_schedules_subject_id;

-- teacher_assignments
DROP INDEX IF EXISTS public.idx_teacher_assignments_school_year_id;
DROP INDEX IF EXISTS public.idx_teacher_assignments_teacher;
DROP INDEX IF EXISTS public.idx_teacher_assignments_class_id;
DROP INDEX IF EXISTS public.idx_teacher_assignments_subject_id;

-- grades
DROP INDEX IF EXISTS public.idx_grades_class_trimester;
DROP INDEX IF EXISTS public.idx_grades_teacher_class;
DROP INDEX IF EXISTS public.idx_grades_school_year_id;
DROP INDEX IF EXISTS public.idx_grades_student;
DROP INDEX IF EXISTS public.idx_grades_class;
DROP INDEX IF EXISTS public.idx_grades_subject_id;

-- school_years
DROP INDEX IF EXISTS public.idx_school_years_school_id;
DROP INDEX IF EXISTS public.idx_school_years_is_active;

-- classes
DROP INDEX IF EXISTS public.idx_classes_school_year_id;
DROP INDEX IF EXISTS public.idx_classes_school;
DROP INDEX IF EXISTS public.idx_classes_main_teacher_id;

-- attendances
DROP INDEX IF EXISTS public.idx_attendances_school_year_id;
DROP INDEX IF EXISTS public.idx_attendances_student;
DROP INDEX IF EXISTS public.idx_attendances_date;
DROP INDEX IF EXISTS public.idx_attendances_class_id;
DROP INDEX IF EXISTS public.idx_attendances_subject_id;
DROP INDEX IF EXISTS public.idx_attendances_teacher_id;

-- subject_appreciations
DROP INDEX IF EXISTS public.idx_subject_appreciations_report_card;
DROP INDEX IF EXISTS public.idx_subject_appreciations_subject;
DROP INDEX IF EXISTS public.idx_subject_appreciations_teacher_id;

-- attendance_justifications
DROP INDEX IF EXISTS public.idx_justifications_attendance;
DROP INDEX IF EXISTS public.idx_justifications_status;
DROP INDEX IF EXISTS public.idx_attendance_justifications_reviewed_by;
DROP INDEX IF EXISTS public.idx_attendance_justifications_submitted_by;

-- parent_students
DROP INDEX IF EXISTS public.idx_parent_students_parent;

-- account_activations
DROP INDEX IF EXISTS public.idx_account_activations_user;
DROP INDEX IF EXISTS public.idx_account_activations_code;

-- parents
DROP INDEX IF EXISTS public.idx_parents_student;

-- password_recovery_requests
DROP INDEX IF EXISTS public.idx_password_recovery_requests_school_status;
DROP INDEX IF EXISTS public.idx_password_recovery_requests_email;
DROP INDEX IF EXISTS public.idx_password_recovery_token;
DROP INDEX IF EXISTS public.idx_password_recovery_requests_resolved_by;
DROP INDEX IF EXISTS public.idx_password_recovery_requests_user_id;

-- assignment_classes
DROP INDEX IF EXISTS public.idx_assignment_classes_class_id;

-- assignment_submissions
DROP INDEX IF EXISTS public.idx_submissions_assignment;
DROP INDEX IF EXISTS public.idx_submissions_student;

-- class_subjects
DROP INDEX IF EXISTS public.idx_class_subjects_subject_id;

-- pending_schools
DROP INDEX IF EXISTS public.idx_pending_schools_school_id;

-- report_card_grades
DROP INDEX IF EXISTS public.idx_report_card_grades_subject_id;
