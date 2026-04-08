/*
  # Create default subjects system

  1. New Tables
    - `default_subjects`
      - `id` (uuid, primary key)
      - `school_id` (uuid, foreign key to schools)
      - `name` (text, French name)
      - `name_ar` (text, Arabic name)
      - `subject_code` (text, unique code)
      - `coefficients` (jsonb, coefficients per level: {"1AM": 2, "2AM": 3, ...})
      - `is_active` (boolean, whether subject is currently used)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on default_subjects
    - Only school admins can manage default subjects
    - All authenticated users can read default subjects for their school

  3. Seed Data
    - Insert default subjects for Algerian middle school (enseignement moyen)
*/

-- Create default_subjects table
CREATE TABLE IF NOT EXISTS default_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  name_ar text NOT NULL,
  subject_code text NOT NULL,
  coefficients jsonb DEFAULT '{}',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(school_id, subject_code)
);

-- Enable RLS
ALTER TABLE default_subjects ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view default subjects for their school"
  ON default_subjects FOR SELECT
  TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Admins can insert default subjects"
  ON default_subjects FOR INSERT
  TO authenticated
  WITH CHECK (
    school_id IN (
      SELECT school_id FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update default subjects"
  ON default_subjects FOR UPDATE
  TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    school_id IN (
      SELECT school_id FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can delete default subjects"
  ON default_subjects FOR DELETE
  TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Create function to seed default subjects for a school
CREATE OR REPLACE FUNCTION seed_default_subjects_for_school(p_school_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Check if subjects already exist for this school
  IF EXISTS (SELECT 1 FROM default_subjects WHERE school_id = p_school_id) THEN
    RETURN;
  END IF;

  -- Insert default subjects for Algerian middle school
  INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients) VALUES
  (p_school_id, 'Langue arabe et littérature', 'اللغة العربية وآدابها', 'ARAB', '{"1AM": 2, "2AM": 3, "3AM": 3, "4AM": 5}'),
  (p_school_id, 'Langue amazighe', 'اللغة الأمازيغية', 'AMAZ', '{"1AM": 2, "2AM": 2, "3AM": 2, "4AM": 2}'),
  (p_school_id, 'Langue française', 'اللغة الفرنسية', 'FRAN', '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 3}'),
  (p_school_id, 'Langue anglaise', 'اللغة الإنجليزية', 'ANGL', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 2}'),
  (p_school_id, 'Mathématiques', 'الرياضيات', 'MATH', '{"1AM": 2, "2AM": 3, "3AM": 3, "4AM": 4}'),
  (p_school_id, 'Sciences de la nature et de la vie (SVT)', 'علوم الطبيعة والحياة', 'SVT', '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 2}'),
  (p_school_id, 'Sciences physiques et technologie', 'العلوم الفيزيائية والتكنولوجيا', 'PHYS', '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 2}'),
  (p_school_id, 'Éducation islamique', 'التربية الإسلامية', 'ISLA', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 2}'),
  (p_school_id, 'Histoire et géographie', 'التاريخ والجغرافيا', 'HIST', '{"1AM": 2, "2AM": 2, "3AM": 2, "4AM": 3}'),
  (p_school_id, 'Éducation civique', 'التربية المدنية', 'CIVI', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'),
  (p_school_id, 'Éducation artistique (arts plastiques ou musique)', 'التربية التشكيلية أو الموسيقية', 'ART', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'),
  (p_school_id, 'Éducation physique et sportive (EPS)', 'التربية البدنية والرياضية', 'EPS', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'),
  (p_school_id, 'Informatique', 'الإعلام الآلي', 'INFO', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}');
END;
$$;

-- Seed default subjects for existing school
DO $$
DECLARE
  school_record RECORD;
BEGIN
  FOR school_record IN SELECT id FROM schools LOOP
    PERFORM seed_default_subjects_for_school(school_record.id);
  END LOOP;
END $$;