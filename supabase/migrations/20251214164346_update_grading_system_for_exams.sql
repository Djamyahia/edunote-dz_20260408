/*
  # Update Grading System for Exam-Based Workflow

  1. Changes
    - Change coefficient field from integer to numeric (percentage 0-100)
    - Add exam_name field to grades table
    - Add appreciation field to report_cards table for teacher comments per student
    - Add indexes for better performance

  2. Notes
    - Coefficient now represents percentage weight (0-100) instead of integer multiplier
    - Each grade represents an exam/assignment with its name
    - Teachers can add appreciations to report cards for each student
*/

-- Update coefficient to use numeric type for percentage
ALTER TABLE grades 
  ALTER COLUMN coefficient TYPE numeric USING coefficient::numeric;

-- Add exam_name field if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'grades' AND column_name = 'exam_name'
  ) THEN
    ALTER TABLE grades ADD COLUMN exam_name text NOT NULL DEFAULT 'Examen';
  END IF;
END $$;

-- Update title to exam_name for clarity (title will be removed later)
UPDATE grades SET exam_name = title WHERE exam_name = 'Examen';

-- Add appreciation field to report_cards if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'report_cards' AND column_name = 'teacher_appreciation'
  ) THEN
    ALTER TABLE report_cards ADD COLUMN teacher_appreciation text;
  END IF;
END $$;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_grades_class_trimester ON grades(class_id, trimester);
CREATE INDEX IF NOT EXISTS idx_grades_teacher_class ON grades(teacher_id, class_id);
CREATE INDEX IF NOT EXISTS idx_report_cards_student_period ON report_cards(student_id, period);
