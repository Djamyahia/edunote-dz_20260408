/*
  # Run Repair for Existing Student Class IDs
  
  1. Purpose
    - Fix any existing students who have incorrect class_id values
    - This repairs students who were affected by previous duplication issues
    
  2. Action
    - Executes the repair_student_class_ids function to fix all students
    - Updates students to match their current enrollment
*/

-- Run the repair function for all students
SELECT repair_student_class_ids();