/*
  # Add School Year to Communications and Messages

  1. Changes
    - Add `school_year_id` to `announcements` table
    - Add `school_year_id` to `messages` table
    - Update RLS policies to filter by school year where applicable

  2. Security
    - Maintain existing RLS policies
    - Ensure data is properly scoped to school years

  3. Notes
    - Communications and messages will now be linked to specific school years
    - This allows proper filtering when switching between school years
*/

-- Add school_year_id to announcements table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'announcements' AND column_name = 'school_year_id'
  ) THEN
    ALTER TABLE announcements ADD COLUMN school_year_id uuid REFERENCES school_years(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Add school_year_id to messages table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'school_year_id'
  ) THEN
    ALTER TABLE messages ADD COLUMN school_year_id uuid REFERENCES school_years(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Update existing announcements to use the active school year
UPDATE announcements
SET school_year_id = (
  SELECT id FROM school_years
  WHERE school_years.school_id = announcements.school_id
  AND school_years.is_active = true
  LIMIT 1
)
WHERE school_year_id IS NULL;

-- Update existing messages to use the active school year
UPDATE messages
SET school_year_id = (
  SELECT id FROM school_years
  WHERE school_years.school_id = (
    SELECT school_id FROM users WHERE users.id = messages.sender_id
  )
  AND school_years.is_active = true
  LIMIT 1
)
WHERE school_year_id IS NULL;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_announcements_school_year ON announcements(school_year_id);
CREATE INDEX IF NOT EXISTS idx_messages_school_year ON messages(school_year_id);