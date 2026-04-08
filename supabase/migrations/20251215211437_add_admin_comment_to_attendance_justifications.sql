/*
  # Add admin_comment column to attendance_justifications
  
  1. Changes
    - Add admin_comment column to store administrator's review comments
    - This is different from the description field which is filled by the submitter
    
  2. Notes
    - This column is optional (nullable)
    - Used when an admin reviews and approves/rejects a justification
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendance_justifications' 
    AND column_name = 'admin_comment'
  ) THEN
    ALTER TABLE attendance_justifications 
    ADD COLUMN admin_comment text;
  END IF;
END $$;
