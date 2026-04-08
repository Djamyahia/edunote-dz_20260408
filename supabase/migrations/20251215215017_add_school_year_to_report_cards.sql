/*
  # Add school_year_id to report_cards
  
  1. Problem
    - report_cards table does not have school_year_id column
    - Parents see bulletins from all years instead of just the active year
    - Cannot filter report cards by school year
    
  2. Solution
    - Add school_year_id column to report_cards table
    - Populate the column based on class relationship
    - Add foreign key constraint
    - Update existing data
    
  3. Security
    - Maintains existing RLS policies
    - Foreign key ensures referential integrity
*/

-- Add school_year_id column to report_cards
ALTER TABLE report_cards 
ADD COLUMN IF NOT EXISTS school_year_id uuid;

-- Populate school_year_id from classes for existing report cards
UPDATE report_cards rc
SET school_year_id = c.school_year_id
FROM classes c
WHERE rc.class_id = c.id
AND rc.school_year_id IS NULL;

-- Make school_year_id NOT NULL after populating data
ALTER TABLE report_cards 
ALTER COLUMN school_year_id SET NOT NULL;

-- Add foreign key constraint
ALTER TABLE report_cards
ADD CONSTRAINT report_cards_school_year_id_fkey 
FOREIGN KEY (school_year_id) 
REFERENCES school_years(id);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_report_cards_school_year_id 
ON report_cards(school_year_id);
