/*
  # Update initialize_default_subjects to support all education levels

  1. Changes
    - Replaces the `initialize_default_subjects` function to include subjects for:
      - Primary school (1AP-5AP): Arabic, French, Math, Islamic Education, Science, History/Geography, Civic Education, Art, PE
      - Middle school (1AM-4AM): Arabic, Tamazight, French, English, Math, Natural Sciences, Physics, Islamic Education, History/Geography, Civic Education, Art, PE, Computer Science
      - High school (1AS-3AS): Arabic, Tamazight, French, English, Math, Natural Sciences, Physics, Islamic Education, History/Geography, Philosophy, Computer Science, PE

  2. Important Notes
    - Uses ON CONFLICT to avoid duplicate subject codes per school
    - Existing subjects are preserved; only new subjects are inserted
    - Returns the number of subjects inserted
*/

CREATE OR REPLACE FUNCTION initialize_default_subjects(p_school_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
  v_school_exists BOOLEAN;
BEGIN
  SELECT EXISTS(SELECT 1 FROM schools WHERE id = p_school_id) INTO v_school_exists;
  IF NOT v_school_exists THEN
    RAISE EXCEPTION 'School not found: %', p_school_id;
  END IF;

  INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
  VALUES
    (p_school_id, 'Langue arabe', 'اللغة العربية', 'ARABE',
      '{"1AP":6,"2AP":6,"3AP":5,"4AP":5,"5AP":5,"1AM":5,"2AM":5,"3AM":5,"4AM":5,"1AS":4,"2AS":4,"3AS":3}'::jsonb, true),
    (p_school_id, 'Tamazight', 'الأمازيغية', 'AMAZIGH',
      '{"1AP":0,"2AP":0,"3AP":3,"4AP":3,"5AP":3,"1AM":3,"2AM":3,"3AM":3,"4AM":3,"1AS":2,"2AS":2,"3AS":2}'::jsonb, true),
    (p_school_id, 'Langue française', 'اللغة الفرنسية', 'FRANCAIS',
      '{"1AP":0,"2AP":0,"3AP":3,"4AP":5,"5AP":5,"1AM":5,"2AM":5,"3AM":5,"4AM":5,"1AS":4,"2AS":4,"3AS":3}'::jsonb, true),
    (p_school_id, 'Langue anglaise', 'اللغة الإنجليزية', 'ANGLAIS',
      '{"1AP":0,"2AP":0,"3AP":0,"4AP":0,"5AP":0,"1AM":3,"2AM":3,"3AM":3,"4AM":3,"1AS":3,"2AS":3,"3AS":3}'::jsonb, true),
    (p_school_id, 'Mathématiques', 'الرياضيات', 'MATHS',
      '{"1AP":5,"2AP":5,"3AP":5,"4AP":5,"5AP":5,"1AM":5,"2AM":5,"3AM":5,"4AM":5,"1AS":5,"2AS":5,"3AS":5}'::jsonb, true),
    (p_school_id, 'Sciences de la nature et de la vie', 'علوم الطبيعة والحياة', 'SVT',
      '{"1AP":0,"2AP":0,"3AP":2,"4AP":2,"5AP":2,"1AM":2,"2AM":2,"3AM":2,"4AM":2,"1AS":3,"2AS":3,"3AS":3}'::jsonb, true),
    (p_school_id, 'Sciences physiques et technologie', 'العلوم الفيزيائية والتكنولوجيا', 'PHYSIQUE',
      '{"1AP":0,"2AP":0,"3AP":0,"4AP":0,"5AP":0,"1AM":2,"2AM":2,"3AM":2,"4AM":2,"1AS":3,"2AS":3,"3AS":3}'::jsonb, true),
    (p_school_id, 'Éducation islamique', 'التربية الإسلامية', 'ISLAM',
      '{"1AP":2,"2AP":2,"3AP":2,"4AP":2,"5AP":2,"1AM":1,"2AM":1,"3AM":1,"4AM":1,"1AS":1,"2AS":1,"3AS":1}'::jsonb, true),
    (p_school_id, 'Histoire et Géographie', 'التاريخ والجغرافيا', 'HISTGEO',
      '{"1AP":0,"2AP":0,"3AP":2,"4AP":2,"5AP":2,"1AM":2,"2AM":2,"3AM":2,"4AM":2,"1AS":3,"2AS":3,"3AS":3}'::jsonb, true),
    (p_school_id, 'Éducation civique', 'التربية المدنية', 'CIVIQUE',
      '{"1AP":1,"2AP":1,"3AP":1,"4AP":1,"5AP":1,"1AM":1,"2AM":1,"3AM":1,"4AM":1,"1AS":0,"2AS":0,"3AS":0}'::jsonb, true),
    (p_school_id, 'Éducation artistique', 'التربية الفنية', 'ARTS',
      '{"1AP":2,"2AP":2,"3AP":2,"4AP":1,"5AP":1,"1AM":1,"2AM":1,"3AM":1,"4AM":1,"1AS":0,"2AS":0,"3AS":0}'::jsonb, true),
    (p_school_id, 'Éducation physique et sportive', 'التربية البدنية والرياضية', 'EPS',
      '{"1AP":2,"2AP":2,"3AP":2,"4AP":2,"5AP":2,"1AM":2,"2AM":2,"3AM":2,"4AM":2,"1AS":2,"2AS":2,"3AS":2}'::jsonb, true),
    (p_school_id, 'Informatique', 'الإعلام الآلي', 'INFO',
      '{"1AP":0,"2AP":0,"3AP":0,"4AP":0,"5AP":0,"1AM":1,"2AM":1,"3AM":1,"4AM":1,"1AS":2,"2AS":2,"3AS":2}'::jsonb, true),
    (p_school_id, 'Éveil scientifique', 'التربية العلمية', 'EVEIL_SCI',
      '{"1AP":2,"2AP":2,"3AP":2,"4AP":2,"5AP":2,"1AM":0,"2AM":0,"3AM":0,"4AM":0,"1AS":0,"2AS":0,"3AS":0}'::jsonb, true),
    (p_school_id, 'Philosophie', 'الفلسفة', 'PHILO',
      '{"1AP":0,"2AP":0,"3AP":0,"4AP":0,"5AP":0,"1AM":0,"2AM":0,"3AM":0,"4AM":0,"1AS":2,"2AS":2,"3AS":3}'::jsonb, true)
  ON CONFLICT (school_id, subject_code) DO NOTHING;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
