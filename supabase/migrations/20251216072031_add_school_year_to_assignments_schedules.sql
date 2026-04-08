/*
  # Add school_year_id to assignments, schedules, and teacher_assignments
  
  1. Problem
    - assignments, schedules, and teacher_assignments tables lack school_year_id
    - Cannot filter homework, schedules, and teacher assignments by school year
    - Data from all years is mixed together
    
  2. Solution
    - Add school_year_id column to assignments table
    - Add school_year_id column to schedules table
    - Add school_year_id column to teacher_assignments table
    - Populate columns based on class relationships
    - Add foreign key constraints
    
  3. Security
    - Maintains existing RLS policies
    - Foreign keys ensure referential integrity
*/

-- Add school_year_id to assignments
ALTER TABLE assignments 
ADD COLUMN IF NOT EXISTS school_year_id uuid;

-- Populate school_year_id for assignments based on class relationship via assignment_classes
UPDATE assignments a
SET school_year_id = c.school_year_id
FROM assignment_classes ac
JOIN classes c ON ac.class_id = c.id
WHERE a.id = ac.assignment_id
AND a.school_year_id IS NULL;

-- Add school_year_id to schedules
ALTER TABLE schedules 
ADD COLUMN IF NOT EXISTS school_year_id uuid;

-- Populate school_year_id for schedules based on class relationship
UPDATE schedules s
SET school_year_id = c.school_year_id
FROM classes c
WHERE s.class_id = c.id
AND s.school_year_id IS NULL;

-- Add school_year_id to teacher_assignments
ALTER TABLE teacher_assignments 
ADD COLUMN IF NOT EXISTS school_year_id uuid;

-- Populate school_year_id for teacher_assignments based on class relationship
UPDATE teacher_assignments ta
SET school_year_id = c.school_year_id
FROM classes c
WHERE ta.class_id = c.id
AND ta.school_year_id IS NULL;

-- Make school_year_id NOT NULL after populating data
ALTER TABLE assignments 
ALTER COLUMN school_year_id SET NOT NULL;

ALTER TABLE schedules 
ALTER COLUMN school_year_id SET NOT NULL;

ALTER TABLE teacher_assignments 
ALTER COLUMN school_year_id SET NOT NULL;

-- Add foreign key constraints
ALTER TABLE assignments
ADD CONSTRAINT assignments_school_year_id_fkey 
FOREIGN KEY (school_year_id) 
REFERENCES school_years(id);

ALTER TABLE schedules
ADD CONSTRAINT schedules_school_year_id_fkey 
FOREIGN KEY (school_year_id) 
REFERENCES school_years(id);

ALTER TABLE teacher_assignments
ADD CONSTRAINT teacher_assignments_school_year_id_fkey 
FOREIGN KEY (school_year_id) 
REFERENCES school_years(id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_assignments_school_year_id 
ON assignments(school_year_id);

CREATE INDEX IF NOT EXISTS idx_schedules_school_year_id 
ON schedules(school_year_id);

CREATE INDEX IF NOT EXISTS idx_teacher_assignments_school_year_id 
ON teacher_assignments(school_year_id);
