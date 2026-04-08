/*
  # Mise à jour de class_enrollments pour utiliser school_year_id

  1. Modifications
    - Ajouter school_year_id à class_enrollments
    - Migrer les données de academic_year (text) vers school_year_id (uuid)
    - Supprimer la colonne academic_year
    
  2. Notes
    - Les inscriptions existantes seront associées à l'année active de l'école
*/

-- Ajouter school_year_id à class_enrollments
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'class_enrollments' AND column_name = 'school_year_id'
  ) THEN
    ALTER TABLE class_enrollments ADD COLUMN school_year_id uuid REFERENCES school_years(id) ON DELETE CASCADE;
    
    -- Associer toutes les inscriptions existantes à l'année scolaire de leur classe
    UPDATE class_enrollments ce
    SET school_year_id = (
      SELECT c.school_year_id 
      FROM classes c 
      WHERE c.id = ce.class_id 
      LIMIT 1
    );
    
    -- Rendre le champ obligatoire
    ALTER TABLE class_enrollments ALTER COLUMN school_year_id SET NOT NULL;
    
    -- Supprimer l'ancienne colonne academic_year
    ALTER TABLE class_enrollments DROP COLUMN IF EXISTS academic_year;
    
    -- Mettre à jour la contrainte unique
    ALTER TABLE class_enrollments DROP CONSTRAINT IF EXISTS class_enrollments_student_id_class_id_academic_year_key;
    ALTER TABLE class_enrollments ADD CONSTRAINT class_enrollments_student_id_class_id_school_year_key 
      UNIQUE(student_id, class_id, school_year_id);
  END IF;
END $$;

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_class_enrollments_school_year_id ON class_enrollments(school_year_id);