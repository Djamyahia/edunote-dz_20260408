/*
  # Add Absence Notification Trigger

  1. Changes
    - Create a function to notify parents when their child is marked absent
    - Create a trigger that automatically creates notifications for parents when absences are recorded
  
  2. Security
    - Function uses SECURITY DEFINER to bypass RLS for notification creation
*/

-- Function to create notification for parent when student is absent
CREATE OR REPLACE FUNCTION notify_parent_of_absence()
RETURNS TRIGGER
SECURITY DEFINER
AS $$
DECLARE
  parent_record RECORD;
  student_name TEXT;
BEGIN
  IF NEW.status IN ('absent', 'late') THEN
    SELECT first_name, last_name INTO student_name
    FROM users
    WHERE id = NEW.student_id;

    FOR parent_record IN
      SELECT parent_id
      FROM parent_students
      WHERE student_id = NEW.student_id
    LOOP
      INSERT INTO notifications (user_id, type, title, message, reference_id, read)
      VALUES (
        parent_record.parent_id,
        'absence',
        CASE 
          WHEN NEW.status = 'absent' THEN 'Absence signalée'
          ELSE 'Retard signalé'
        END,
        CASE 
          WHEN NEW.status = 'absent' THEN 'Votre enfant a été marqué absent le ' || TO_CHAR(NEW.date, 'DD/MM/YYYY')
          ELSE 'Votre enfant a été marqué en retard le ' || TO_CHAR(NEW.date, 'DD/MM/YYYY')
        END,
        NEW.id,
        false
      );
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS absence_notification_trigger ON attendances;
CREATE TRIGGER absence_notification_trigger
  AFTER INSERT ON attendances
  FOR EACH ROW
  EXECUTE FUNCTION notify_parent_of_absence();
