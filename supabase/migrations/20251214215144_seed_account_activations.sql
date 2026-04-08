/*
  # Seed account activations data
  
  1. Changes
    - Add account activation records for existing users
    - Generate unique activation codes for each user
  
  2. Notes
    - Admin users are marked as activated by default
    - Students, teachers, and parents need activation
*/

DO $$
DECLARE
  user_record RECORD;
  activation_code_val TEXT;
BEGIN
  FOR user_record IN 
    SELECT id, role FROM users
  LOOP
    activation_code_val := SUBSTRING(MD5(RANDOM()::TEXT || user_record.id::TEXT) FROM 1 FOR 12);
    
    INSERT INTO account_activations (user_id, activation_code, is_activated, activated_at)
    VALUES (
      user_record.id,
      activation_code_val,
      user_record.role = 'admin',
      CASE WHEN user_record.role = 'admin' THEN NOW() ELSE NULL END
    )
    ON CONFLICT (user_id) DO NOTHING;
  END LOOP;
END $$;
