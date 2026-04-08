/*
  # Add missing columns to pending_schools table

  ## Changes
  - Add `admin_first_name_ar` (text): Arabic first name of the admin
  - Add `admin_last_name_ar` (text): Arabic last name of the admin
  - Add `admin_phone` (text): Phone number of the admin

  These columns exist in the application form but were missing from the database table,
  causing a schema cache error when submitting school registration requests.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pending_schools' AND column_name = 'admin_first_name_ar'
  ) THEN
    ALTER TABLE pending_schools ADD COLUMN admin_first_name_ar text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pending_schools' AND column_name = 'admin_last_name_ar'
  ) THEN
    ALTER TABLE pending_schools ADD COLUMN admin_last_name_ar text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pending_schools' AND column_name = 'admin_phone'
  ) THEN
    ALTER TABLE pending_schools ADD COLUMN admin_phone text;
  END IF;
END $$;
