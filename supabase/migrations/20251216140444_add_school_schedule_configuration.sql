/*
  # Add school schedule configuration

  1. Changes
    - Add `week_start_day` column to schools table (default: 'sunday')
    - Add `weekend_days` column to schools table (default: ['friday', 'saturday'])
    - These fields allow schools to configure their weekly schedule

  2. Security
    - No RLS changes needed, existing policies apply
*/

-- Add schedule configuration columns to schools table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'schools' AND column_name = 'week_start_day'
  ) THEN
    ALTER TABLE schools ADD COLUMN week_start_day text DEFAULT 'sunday';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'schools' AND column_name = 'weekend_days'
  ) THEN
    ALTER TABLE schools ADD COLUMN weekend_days text[] DEFAULT ARRAY['friday', 'saturday'];
  END IF;
END $$;

-- Add check constraint to ensure valid day names
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'valid_week_start_day'
  ) THEN
    ALTER TABLE schools ADD CONSTRAINT valid_week_start_day
      CHECK (week_start_day IN ('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'));
  END IF;
END $$;