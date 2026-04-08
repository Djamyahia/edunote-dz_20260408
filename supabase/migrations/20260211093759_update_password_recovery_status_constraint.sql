/*
  # Update password recovery status constraint

  1. Changes
    - Drop old status check constraint
    - Add new check constraint with additional statuses: expired, completed
*/

-- Drop the old constraint
ALTER TABLE password_recovery_requests DROP CONSTRAINT IF EXISTS password_recovery_requests_status_check;

-- Add new constraint with all needed statuses
ALTER TABLE password_recovery_requests 
ADD CONSTRAINT password_recovery_requests_status_check 
CHECK (status IN ('pending', 'approved', 'rejected', 'expired', 'completed'));