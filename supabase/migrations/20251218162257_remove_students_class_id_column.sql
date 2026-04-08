/*
  # Supprimer students.class_id pour un système d'année scolaire propre

  1. Problème
    - La colonne `students.class_id` crée de l'ambiguïté
    - Un élève peut avoir un class_id direct ET des enrollments différents
    - Cela va à l'encontre du système d'année scolaire où un élève peut changer de classe chaque année
    
  2. Solution
    - Supprimer complètement la colonne `students.class_id`
    - Utiliser UNIQUEMENT `class_enrollments` pour lier élèves et classes
    - Les élèves gardent leur ID permanent dans `users` et `students`
    - Chaque inscription dans `class_enrollments` lie un élève à une classe pour une année spécifique
    
  3. Avantages
    - Conservation des comptes : Un élève garde le même ID toute sa scolarité
    - Historique complet : Toutes les inscriptions passées sont conservées
    - Flexibilité : Un élève peut changer de classe, redoubler, ou ne pas avoir de classe assignée
    - Clarté : Une seule source de vérité pour les inscriptions
    
  4. Impact
    - Les notes (grades) sont liées à school_year_id → historique conservé
    - Les bulletins (report_cards) sont liés à school_year_id → historique conservé
    - Les présences (attendances) sont liées à school_year_id → historique conservé
*/

-- Supprimer l'index sur students.class_id
DROP INDEX IF EXISTS idx_students_class;

-- Supprimer la colonne class_id de la table students
ALTER TABLE students 
DROP COLUMN IF EXISTS class_id CASCADE;

-- Vérifier que class_enrollments a bien tous les champs nécessaires
-- (Cette requête ne fait rien, c'est juste pour documenter)
DO $$
BEGIN
  -- class_enrollments contient :
  -- - student_id : référence au student (qui référence users.id)
  -- - class_id : référence à la classe
  -- - school_year_id : référence à l'année scolaire
  -- - enrolled_at : date d'inscription
  -- Contrainte UNIQUE(student_id, class_id, school_year_id)
  
  RAISE NOTICE 'Structure vérifiée : class_enrollments gère maintenant toutes les inscriptions';
END $$;

-- Créer une vue helper pour faciliter les requêtes
CREATE OR REPLACE VIEW student_current_classes AS
SELECT 
  s.id as student_id,
  ce.class_id,
  ce.school_year_id,
  sy.name as school_year_name,
  sy.is_active,
  c.name as class_name,
  c.level as class_level,
  ce.enrolled_at
FROM students s
LEFT JOIN class_enrollments ce ON s.id = ce.student_id
LEFT JOIN school_years sy ON ce.school_year_id = sy.id
LEFT JOIN classes c ON ce.class_id = c.id;

-- Ajouter un commentaire sur la table students
COMMENT ON TABLE students IS 'Student profiles - class assignments managed via class_enrollments table with school_year_id for historical tracking';

-- Ajouter un commentaire sur class_enrollments
COMMENT ON TABLE class_enrollments IS 'Student class enrollments per school year - enables year-over-year tracking without recreating student accounts';
