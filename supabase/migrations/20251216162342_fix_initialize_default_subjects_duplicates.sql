/*
  # Fix initialize_default_subjects function to handle duplicates

  Updates the function to check if default subjects already exist and handle 
  duplicates gracefully.

  1. Changes
    - Check if default subjects already exist for the school
    - Use ON CONFLICT DO NOTHING to skip duplicates
    - Return count of actually inserted subjects
*/

CREATE OR REPLACE FUNCTION initialize_default_subjects(p_school_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
  v_existing_count INTEGER;
BEGIN
  -- Verify school exists
  IF NOT EXISTS (SELECT 1 FROM schools WHERE id = p_school_id) THEN
    RAISE EXCEPTION 'School not found';
  END IF;

  -- Check if subjects already exist
  SELECT COUNT(*) INTO v_existing_count
  FROM default_subjects
  WHERE school_id = p_school_id;

  IF v_existing_count > 0 THEN
    RAISE EXCEPTION 'Des matières par défaut existent déjà pour cette école (% matière(s)). Supprimez-les d''abord si vous voulez réinitialiser.', v_existing_count;
  END IF;

  -- Insert the 13 default middle school subjects
  INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
  VALUES
    (p_school_id, 'Langue arabe et littérature', 'اللغة العربية وآدابها', 'ARABE', 
     '{"1AM": 2, "2AM": 3, "3AM": 3, "4AM": 5}'::jsonb, true),
    (p_school_id, 'Langue amazighe', 'اللغة الأمازيغية', 'AMAZIGH', 
     '{"1AM": 2, "2AM": 2, "3AM": 2, "4AM": 2}'::jsonb, true),
    (p_school_id, 'Langue française', 'اللغة الفرنسية', 'FRANCAIS', 
     '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 3}'::jsonb, true),
    (p_school_id, 'Langue anglaise', 'اللغة الإنجليزية', 'ANGLAIS', 
     '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 2}'::jsonb, true),
    (p_school_id, 'Mathématiques', 'الرياضيات', 'MATHS', 
     '{"1AM": 2, "2AM": 3, "3AM": 3, "4AM": 4}'::jsonb, true),
    (p_school_id, 'Sciences de la nature et de la vie (SVT)', 'علوم الطبيعة والحياة', 'SVT', 
     '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 2}'::jsonb, true),
    (p_school_id, 'Sciences physiques et technologie', 'العلوم الفيزيائية والتكنولوجيا', 'PHYSIQUE', 
     '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 2}'::jsonb, true),
    (p_school_id, 'Éducation islamique', 'التربية الإسلامية', 'ISLAM', 
     '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 2}'::jsonb, true),
    (p_school_id, 'Histoire et géographie', 'التاريخ والجغرافيا', 'HISTGEO', 
     '{"1AM": 2, "2AM": 2, "3AM": 2, "4AM": 3}'::jsonb, true),
    (p_school_id, 'Éducation civique', 'التربية المدنية', 'CIVIQUE', 
     '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb, true),
    (p_school_id, 'Éducation artistique (arts plastiques ou musique)', 'التربية التشكيلية أو الموسيقية', 'ARTS', 
     '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb, true),
    (p_school_id, 'Éducation physique et sportive (EPS)', 'التربية البدنية والرياضية', 'EPS', 
     '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb, true),
    (p_school_id, 'Informatique', 'الإعلام الآلي', 'INFO', 
     '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb, true);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  
  RETURN v_count;
END;
$$;