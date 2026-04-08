/*
  # Add Announcements System and Message Replies

  1. New Tables
    - `announcements` - School-wide or class-specific announcements
    - `announcement_reads` - Track which users have read announcements  
    - `message_replies` - Replies to messages for threaded conversations

  2. Modifications
    - Add `published` column to existing `report_cards` table if not exists

  3. Security
    - Enable RLS on all new tables
    - Add policies for authenticated users based on roles
*/

-- Add published column to report_cards if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'report_cards' AND column_name = 'published'
  ) THEN
    ALTER TABLE report_cards ADD COLUMN published boolean DEFAULT false;
    ALTER TABLE report_cards ADD COLUMN published_at timestamptz;
  END IF;
END $$;

-- Create announcements table
CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  target_audience text[] NOT NULL DEFAULT ARRAY['students', 'parents', 'teachers'],
  target_class_id uuid REFERENCES classes(id) ON DELETE SET NULL,
  priority text DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
  published boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create announcement_reads table
CREATE TABLE IF NOT EXISTS announcement_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id uuid NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  read_at timestamptz DEFAULT now(),
  UNIQUE(announcement_id, user_id)
);

-- Create message_replies table
CREATE TABLE IF NOT EXISTS message_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcement_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_replies ENABLE ROW LEVEL SECURITY;

-- Announcements policies
CREATE POLICY "Admins can manage announcements"
  ON announcements FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = announcements.school_id
      AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = announcements.school_id
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Users can view published announcements targeted at them"
  ON announcements FOR SELECT
  TO authenticated
  USING (
    announcements.published = true
    AND EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = announcements.school_id
      AND users.role = ANY(announcements.target_audience)
      AND (
        announcements.target_class_id IS NULL
        OR EXISTS (
          SELECT 1 FROM class_enrollments
          WHERE class_enrollments.student_id = users.id
          AND class_enrollments.class_id = announcements.target_class_id
        )
        OR EXISTS (
          SELECT 1 FROM parent_students ps
          JOIN class_enrollments ce ON ce.student_id = ps.student_id
          WHERE ps.parent_id = users.id
          AND ce.class_id = announcements.target_class_id
        )
        OR users.role IN ('admin', 'teacher')
      )
    )
  );

-- Announcement reads policies
CREATE POLICY "Users can manage their announcement reads"
  ON announcement_reads FOR ALL
  TO authenticated
  USING (announcement_reads.user_id = auth.uid())
  WITH CHECK (announcement_reads.user_id = auth.uid());

-- Message replies policies
CREATE POLICY "Users can view replies to their messages"
  ON message_replies FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM messages
      WHERE messages.id = message_replies.message_id
      AND (messages.sender_id = auth.uid() OR messages.recipient_id = auth.uid())
    )
  );

CREATE POLICY "Users can reply to messages"
  ON message_replies FOR INSERT
  TO authenticated
  WITH CHECK (
    message_replies.sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM messages
      WHERE messages.id = message_replies.message_id
      AND (messages.sender_id = auth.uid() OR messages.recipient_id = auth.uid())
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_announcements_school ON announcements(school_id);
CREATE INDEX IF NOT EXISTS idx_announcements_class ON announcements(target_class_id);
CREATE INDEX IF NOT EXISTS idx_announcement_reads_announcement ON announcement_reads(announcement_id);
CREATE INDEX IF NOT EXISTS idx_announcement_reads_user ON announcement_reads(user_id);
CREATE INDEX IF NOT EXISTS idx_message_replies_message ON message_replies(message_id);
