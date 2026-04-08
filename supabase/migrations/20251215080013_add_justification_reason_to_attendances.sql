/*
  # Add justification reason to attendances

  1. Changes
    - Add `justification_reason` column to `attendances` table
      - Stores the parent/student's explanation for the absence
      - Used when justifying absences through the parent portal
    
  2. Notes
    - This allows parents to provide context when marking an absence as justified
    - The field is optional and only populated when a justification is submitted
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendances' AND column_name = 'justification_reason'
  ) THEN
    ALTER TABLE attendances ADD COLUMN justification_reason text;
  END IF;
END $$;
