/*
  # Système d'année scolaire

  1. Nouvelle table
    - `school_years` : Table pour gérer les années scolaires
      - `id` (uuid, primary key)
      - `school_id` (uuid, référence à schools)
      - `name` (text, ex: "2024-2025")
      - `start_date` (date)
      - `end_date` (date)
      - `is_active` (boolean, une seule année active par école)
      - `created_at` (timestamptz)
      
  2. Ajout de school_year_id aux tables existantes
    - `classes`
    - `attendances`
    - `grades`
    - `messages`
    - `message_recipients`
    - `announcements`
    - `announcement_recipients`
    
  3. Migration des données existantes
    - Créer une année scolaire par défaut "2024-2025" pour chaque école
    - Associer toutes les données existantes à cette année

  4. Sécurité
    - RLS policies pour school_years
    - Fonction pour récupérer l'année scolaire active
*/

-- Créer la table school_years
CREATE TABLE IF NOT EXISTS school_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  is_active boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE(school_id, name)
);

ALTER TABLE school_years ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view school years of their school"
  ON school_years FOR SELECT
  TO authenticated
  USING (
    school_id IN (
      SELECT school_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage school years"
  ON school_years FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
      AND school_id = school_years.school_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
      AND school_id = school_years.school_id
    )
  );

-- Créer une année scolaire par défaut pour chaque école
INSERT INTO school_years (school_id, name, start_date, end_date, is_active)
SELECT 
  id as school_id,
  '2024-2025' as name,
  '2024-09-01'::date as start_date,
  '2025-06-30'::date as end_date,
  true as is_active
FROM schools
ON CONFLICT (school_id, name) DO NOTHING;

-- Ajouter school_year_id à la table classes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'classes' AND column_name = 'school_year_id'
  ) THEN
    ALTER TABLE classes ADD COLUMN school_year_id uuid REFERENCES school_years(id) ON DELETE CASCADE;
    
    -- Associer toutes les classes existantes à l'année active de leur école
    UPDATE classes c
    SET school_year_id = (
      SELECT sy.id 
      FROM school_years sy 
      WHERE sy.school_id = c.school_id 
      AND sy.is_active = true 
      LIMIT 1
    );
    
    -- Rendre le champ obligatoire
    ALTER TABLE classes ALTER COLUMN school_year_id SET NOT NULL;
  END IF;
END $$;

-- Ajouter school_year_id à la table attendances
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendances' AND column_name = 'school_year_id'
  ) THEN
    ALTER TABLE attendances ADD COLUMN school_year_id uuid REFERENCES school_years(id) ON DELETE CASCADE;
    
    UPDATE attendances a
    SET school_year_id = (
      SELECT c.school_year_id 
      FROM classes c 
      WHERE c.id = a.class_id 
      LIMIT 1
    );
    
    ALTER TABLE attendances ALTER COLUMN school_year_id SET NOT NULL;
  END IF;
END $$;

-- Ajouter school_year_id à la table grades
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'grades' AND column_name = 'school_year_id'
  ) THEN
    ALTER TABLE grades ADD COLUMN school_year_id uuid REFERENCES school_years(id) ON DELETE CASCADE;
    
    UPDATE grades g
    SET school_year_id = (
      SELECT c.school_year_id 
      FROM classes c 
      WHERE c.id = g.class_id 
      LIMIT 1
    );
    
    ALTER TABLE grades ALTER COLUMN school_year_id SET NOT NULL;
  END IF;
END $$;

-- Ajouter school_year_id à la table messages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'school_year_id'
  ) THEN
    ALTER TABLE messages ADD COLUMN school_year_id uuid REFERENCES school_years(id) ON DELETE CASCADE;
    
    UPDATE messages m
    SET school_year_id = (
      SELECT sy.id 
      FROM school_years sy 
      JOIN users u ON u.school_id = sy.school_id
      WHERE u.id = m.sender_id 
      AND sy.is_active = true 
      LIMIT 1
    );
    
    ALTER TABLE messages ALTER COLUMN school_year_id SET NOT NULL;
  END IF;
END $$;

-- Ajouter school_year_id à la table announcements
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'announcements' AND column_name = 'school_year_id'
  ) THEN
    ALTER TABLE announcements ADD COLUMN school_year_id uuid REFERENCES school_years(id) ON DELETE CASCADE;
    
    UPDATE announcements a
    SET school_year_id = (
      SELECT sy.id 
      FROM school_years sy 
      JOIN users u ON u.school_id = sy.school_id
      WHERE u.id = a.author_id 
      AND sy.is_active = true 
      LIMIT 1
    );
    
    ALTER TABLE announcements ALTER COLUMN school_year_id SET NOT NULL;
  END IF;
END $$;

-- Créer une fonction pour récupérer l'année scolaire active
CREATE OR REPLACE FUNCTION get_active_school_year(p_school_id uuid)
RETURNS uuid AS $$
  SELECT id FROM school_years 
  WHERE school_id = p_school_id 
  AND is_active = true 
  LIMIT 1;
$$ LANGUAGE sql STABLE;

-- Créer un trigger pour s'assurer qu'une seule année est active par école
CREATE OR REPLACE FUNCTION ensure_single_active_year()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_active = true THEN
    UPDATE school_years 
    SET is_active = false 
    WHERE school_id = NEW.school_id 
    AND id != NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_ensure_single_active_year
  BEFORE INSERT OR UPDATE ON school_years
  FOR EACH ROW
  WHEN (NEW.is_active = true)
  EXECUTE FUNCTION ensure_single_active_year();

-- Créer des index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_school_years_school_id ON school_years(school_id);
CREATE INDEX IF NOT EXISTS idx_school_years_is_active ON school_years(is_active);
CREATE INDEX IF NOT EXISTS idx_classes_school_year_id ON classes(school_year_id);
CREATE INDEX IF NOT EXISTS idx_attendances_school_year_id ON attendances(school_year_id);
CREATE INDEX IF NOT EXISTS idx_grades_school_year_id ON grades(school_year_id);
CREATE INDEX IF NOT EXISTS idx_messages_school_year_id ON messages(school_year_id);
CREATE INDEX IF NOT EXISTS idx_announcements_school_year_id ON announcements(school_year_id);