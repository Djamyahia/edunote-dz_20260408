/*
  # Create school settings for bulletin customization

  1. New Table
    - `school_settings`
      - `id` (uuid, primary key)
      - `school_id` (uuid, foreign key to schools)
      - `bulletin_header` (text) - Header text for bulletins (e.g., "République Algérienne Démocratique et Populaire")
      - `ministry_name` (text) - Ministry name (e.g., "Ministère de l'Éducation Nationale")
      - `school_name_ar` (text) - School name in Arabic
      - `school_address` (text) - School address
      - `school_phone` (text) - School phone number
      - `school_email` (text) - School email
      - `logo_url` (text) - School logo URL
      - `bulletin_footer` (text) - Footer text for bulletins
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
  
  2. Security
    - Enable RLS on `school_settings` table
    - Add policies for school admins to manage settings
*/

CREATE TABLE IF NOT EXISTS school_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES schools(id) ON DELETE CASCADE NOT NULL UNIQUE,
  bulletin_header text DEFAULT 'République Algérienne Démocratique et Populaire',
  ministry_name text DEFAULT 'Ministère de l''Éducation Nationale',
  school_name_ar text,
  school_address text,
  school_phone text,
  school_email text,
  logo_url text,
  bulletin_footer text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE school_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School admins can read school settings"
  ON school_settings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = school_settings.school_id
      AND users.role IN ('admin', 'teacher')
    )
  );

CREATE POLICY "School admins can update school settings"
  ON school_settings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = school_settings.school_id
      AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = school_settings.school_id
      AND users.role = 'admin'
    )
  );

CREATE POLICY "School admins can insert school settings"
  ON school_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = school_settings.school_id
      AND users.role = 'admin'
    )
  );

DO $$
DECLARE
  school_record RECORD;
BEGIN
  FOR school_record IN SELECT id FROM schools
  LOOP
    INSERT INTO school_settings (school_id)
    VALUES (school_record.id)
    ON CONFLICT (school_id) DO NOTHING;
  END LOOP;
END $$;
