/*
  # Add Statistics Columns to Bulletins

  ## Changes
  
  1. Report Cards Table
    - Add `class_average` - moyenne générale de la classe
    - Add `class_min` - moyenne générale minimale de la classe
    - Add `class_max` - moyenne générale maximale de la classe
  
  2. Report Card Grades Table (moyennes par matière)
    - Add `class_average` - moyenne de la classe pour cette matière
    - Add `class_min` - note minimale de la classe pour cette matière
    - Add `class_max` - note maximale de la classe pour cette matière
  
  3. Grades Table (notes d'examens)
    - Add `class_average` - moyenne de la classe pour cet examen
    - Add `class_min` - note minimale de la classe pour cet examen
    - Add `class_max` - note maximale de la classe pour cet examen
*/

-- Add statistics columns to report_cards
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'report_cards' AND column_name = 'class_average'
  ) THEN
    ALTER TABLE report_cards ADD COLUMN class_average numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'report_cards' AND column_name = 'class_min'
  ) THEN
    ALTER TABLE report_cards ADD COLUMN class_min numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'report_cards' AND column_name = 'class_max'
  ) THEN
    ALTER TABLE report_cards ADD COLUMN class_max numeric;
  END IF;
END $$;

-- Add statistics columns to report_card_grades
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'report_card_grades' AND column_name = 'class_average'
  ) THEN
    ALTER TABLE report_card_grades ADD COLUMN class_average numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'report_card_grades' AND column_name = 'class_min'
  ) THEN
    ALTER TABLE report_card_grades ADD COLUMN class_min numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'report_card_grades' AND column_name = 'class_max'
  ) THEN
    ALTER TABLE report_card_grades ADD COLUMN class_max numeric;
  END IF;
END $$;

-- Add statistics columns to grades
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'grades' AND column_name = 'class_average'
  ) THEN
    ALTER TABLE grades ADD COLUMN class_average numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'grades' AND column_name = 'class_min'
  ) THEN
    ALTER TABLE grades ADD COLUMN class_min numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'grades' AND column_name = 'class_max'
  ) THEN
    ALTER TABLE grades ADD COLUMN class_max numeric;
  END IF;
END $$;