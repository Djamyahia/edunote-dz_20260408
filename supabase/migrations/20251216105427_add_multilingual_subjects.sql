/*
  # Add multilingual support for subjects

  1. Changes
    - Add name_ar column to subjects table for Arabic names
    - Update existing subjects with empty Arabic names (to be filled by admin)

  2. Notes
    - name column remains for French names
    - name_ar is optional to allow gradual migration
*/

-- Add Arabic name column to subjects
ALTER TABLE subjects
ADD COLUMN IF NOT EXISTS name_ar text;

-- Add comment to clarify column usage
COMMENT ON COLUMN subjects.name IS 'French name of the subject';
COMMENT ON COLUMN subjects.name_ar IS 'Arabic name of the subject';
