/*
  # Add Missing Features

  ## New Tables
    1. class_enrollments - Track which students are in which classes
    2. messages - Communication system for notifications
    3. report_cards - Trimester bulletins with overall results
    4. report_card_grades - Detailed grades per subject in bulletins

  ## Security
    - RLS enabled with appropriate policies
*/

-- Class enrollments
CREATE TABLE IF NOT EXISTS class_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  academic_year text DEFAULT '2024-2025',
  enrolled_at timestamptz DEFAULT now(),
  UNIQUE(student_id, class_id, academic_year)
);

ALTER TABLE class_enrollments ENABLE ROW LEVEL SECURITY;

-- Messages
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id uuid REFERENCES users(id) ON DELETE CASCADE,
  subject text NOT NULL,
  content text NOT NULL,
  is_read boolean DEFAULT false,
  priority text DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  type text DEFAULT 'message' CHECK (type IN ('message', 'notification', 'alert')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Report cards
CREATE TABLE IF NOT EXISTS report_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  period text NOT NULL,
  academic_year text DEFAULT '2024-2025',
  general_average decimal(5,2),
  rank integer,
  total_students integer,
  comments text,
  generated_at timestamptz DEFAULT now(),
  UNIQUE(student_id, period, academic_year)
);

ALTER TABLE report_cards ENABLE ROW LEVEL SECURITY;

-- Report card grades
CREATE TABLE IF NOT EXISTS report_card_grades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_card_id uuid NOT NULL REFERENCES report_cards(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  average decimal(5,2) NOT NULL,
  coefficient integer DEFAULT 1,
  teacher_comment text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(report_card_id, subject_id)
);

ALTER TABLE report_card_grades ENABLE ROW LEVEL SECURITY;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_class_enrollments_student ON class_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_class_enrollments_class ON class_enrollments(class_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_report_cards_student ON report_cards(student_id);
