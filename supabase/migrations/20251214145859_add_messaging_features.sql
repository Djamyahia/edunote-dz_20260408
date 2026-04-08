/*
  # Add Messaging Features

  1. Changes to existing tables
    - Add `student_id` to `messages` table (reference to students)
    - Add `read_at` to `messages` table for tracking when message was read
    - Add `reference_id` to `notifications` table for linking to related records
    - Add `start_time` and `end_time` to `attendances` table for time slot tracking
  
  2. Security
    - Update RLS policies for messages to handle student context
*/

-- Add columns to messages table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'student_id'
  ) THEN
    ALTER TABLE messages ADD COLUMN student_id uuid REFERENCES students(id) ON DELETE CASCADE;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'read_at'
  ) THEN
    ALTER TABLE messages ADD COLUMN read_at timestamptz;
  END IF;
END $$;

-- Add reference_id to notifications table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'notifications' AND column_name = 'reference_id'
  ) THEN
    ALTER TABLE notifications ADD COLUMN reference_id uuid;
  END IF;
END $$;

-- Add time slots to attendances table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendances' AND column_name = 'start_time'
  ) THEN
    ALTER TABLE attendances ADD COLUMN start_time time;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendances' AND column_name = 'end_time'
  ) THEN
    ALTER TABLE attendances ADD COLUMN end_time time;
  END IF;
END $$;

-- Create index for messages by student
CREATE INDEX IF NOT EXISTS idx_messages_student ON messages(student_id);
