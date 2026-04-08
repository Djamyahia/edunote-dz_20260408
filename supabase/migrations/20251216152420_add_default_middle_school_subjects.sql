/*
  # Add Default Middle School Subjects

  This migration adds the standard middle school (collège) subjects for all existing schools.
  
  ## Subjects Added
  
  For each school, the following 13 subjects are added with their coefficients for each level (1AM-4AM):
  
  1. Langue arabe et littérature (اللغة العربية وآدابها) - ARABE
     - 1AM: 2, 2AM: 3, 3AM: 3, 4AM: 5
  
  2. Langue amazighe (اللغة الأمازيغية) - AMAZIGH
     - 1AM: 2, 2AM: 2, 3AM: 2, 4AM: 2
  
  3. Langue française (اللغة الفرنسية) - FRANCAIS
     - 1AM: 1, 2AM: 2, 3AM: 2, 4AM: 3
  
  4. Langue anglaise (اللغة الإنجليزية) - ANGLAIS
     - 1AM: 1, 2AM: 1, 3AM: 1, 4AM: 2
  
  5. Mathématiques (الرياضيات) - MATHS
     - 1AM: 2, 2AM: 3, 3AM: 3, 4AM: 4
  
  6. Sciences de la nature et de la vie (علوم الطبيعة والحياة) - SVT
     - 1AM: 1, 2AM: 2, 3AM: 2, 4AM: 2
  
  7. Sciences physiques et technologie (العلوم الفيزيائية والتكنولوجيا) - PHYSIQUE
     - 1AM: 1, 2AM: 2, 3AM: 2, 4AM: 2
  
  8. Éducation islamique (التربية الإسلامية) - ISLAM
     - 1AM: 1, 2AM: 1, 3AM: 1, 4AM: 2
  
  9. Histoire et géographie (التاريخ والجغرافيا) - HISTGEO
     - 1AM: 2, 2AM: 2, 3AM: 2, 4AM: 3
  
  10. Éducation civique (التربية المدنية) - CIVIQUE
      - 1AM: 1, 2AM: 1, 3AM: 1, 4AM: 1
  
  11. Éducation artistique (التربية التشكيلية أو الموسيقية) - ARTS
      - 1AM: 1, 2AM: 1, 3AM: 1, 4AM: 1
  
  12. Éducation physique et sportive (التربية البدنية والرياضية) - EPS
      - 1AM: 1, 2AM: 1, 3AM: 1, 4AM: 1
  
  13. Informatique (الإعلام الآلي) - INFO
      - 1AM: 1, 2AM: 1, 3AM: 1, 4AM: 1
  
  ## Notes
  
  - These subjects are inserted only if they don't already exist for each school
  - All subjects are marked as active (is_active = true)
  - Subject codes are standardized for easy reference
  - Coefficients represent hours per week for each level
*/

DO $$
DECLARE
  school_record RECORD;
BEGIN
  FOR school_record IN SELECT id FROM schools
  LOOP
    -- 1. Langue arabe et littérature
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Langue arabe et littérature',
      'اللغة العربية وآدابها',
      'ARABE',
      '{"1AM": 2, "2AM": 3, "3AM": 3, "4AM": 5}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'ARABE'
    );

    -- 2. Langue amazighe
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Langue amazighe',
      'اللغة الأمازيغية',
      'AMAZIGH',
      '{"1AM": 2, "2AM": 2, "3AM": 2, "4AM": 2}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'AMAZIGH'
    );

    -- 3. Langue française
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Langue française',
      'اللغة الفرنسية',
      'FRANCAIS',
      '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 3}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'FRANCAIS'
    );

    -- 4. Langue anglaise
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Langue anglaise',
      'اللغة الإنجليزية',
      'ANGLAIS',
      '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 2}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'ANGLAIS'
    );

    -- 5. Mathématiques
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Mathématiques',
      'الرياضيات',
      'MATHS',
      '{"1AM": 2, "2AM": 3, "3AM": 3, "4AM": 4}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'MATHS'
    );

    -- 6. Sciences de la nature et de la vie (SVT)
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Sciences de la nature et de la vie (SVT)',
      'علوم الطبيعة والحياة',
      'SVT',
      '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 2}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'SVT'
    );

    -- 7. Sciences physiques et technologie
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Sciences physiques et technologie',
      'العلوم الفيزيائية والتكنولوجيا',
      'PHYSIQUE',
      '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 2}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'PHYSIQUE'
    );

    -- 8. Éducation islamique
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Éducation islamique',
      'التربية الإسلامية',
      'ISLAM',
      '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 2}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'ISLAM'
    );

    -- 9. Histoire et géographie
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Histoire et géographie',
      'التاريخ والجغرافيا',
      'HISTGEO',
      '{"1AM": 2, "2AM": 2, "3AM": 2, "4AM": 3}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'HISTGEO'
    );

    -- 10. Éducation civique
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Éducation civique',
      'التربية المدنية',
      'CIVIQUE',
      '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'CIVIQUE'
    );

    -- 11. Éducation artistique
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Éducation artistique (arts plastiques ou musique)',
      'التربية التشكيلية أو الموسيقية',
      'ARTS',
      '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'ARTS'
    );

    -- 12. Éducation physique et sportive
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Éducation physique et sportive (EPS)',
      'التربية البدنية والرياضية',
      'EPS',
      '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'EPS'
    );

    -- 13. Informatique
    INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
    SELECT 
      school_record.id,
      'Informatique',
      'الإعلام الآلي',
      'INFO',
      '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb,
      true
    WHERE NOT EXISTS (
      SELECT 1 FROM default_subjects 
      WHERE school_id = school_record.id 
      AND subject_code = 'INFO'
    );

  END LOOP;
END $$;