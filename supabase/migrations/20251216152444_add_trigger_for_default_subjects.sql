/*
  # Add Trigger for Automatic Default Subjects Creation

  This migration creates a trigger that automatically adds default middle school subjects
  whenever a new school is created.
  
  ## Changes
  
  1. Creates a function `create_default_subjects_for_school()` that inserts the 13 standard subjects
  2. Creates a trigger on the `schools` table that fires after insert
  3. Ensures new schools automatically get all default subjects with proper coefficients
  
  ## Security
  
  - Function is secure and only inserts data for the newly created school
  - Uses proper conflict handling to avoid duplicates
*/

-- Create function to add default subjects for a new school
CREATE OR REPLACE FUNCTION create_default_subjects_for_school()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert all 13 default middle school subjects
  INSERT INTO default_subjects (school_id, name, name_ar, subject_code, coefficients, is_active)
  VALUES
    (NEW.id, 'Langue arabe et littérature', 'اللغة العربية وآدابها', 'ARABE', '{"1AM": 2, "2AM": 3, "3AM": 3, "4AM": 5}'::jsonb, true),
    (NEW.id, 'Langue amazighe', 'اللغة الأمازيغية', 'AMAZIGH', '{"1AM": 2, "2AM": 2, "3AM": 2, "4AM": 2}'::jsonb, true),
    (NEW.id, 'Langue française', 'اللغة الفرنسية', 'FRANCAIS', '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 3}'::jsonb, true),
    (NEW.id, 'Langue anglaise', 'اللغة الإنجليزية', 'ANGLAIS', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 2}'::jsonb, true),
    (NEW.id, 'Mathématiques', 'الرياضيات', 'MATHS', '{"1AM": 2, "2AM": 3, "3AM": 3, "4AM": 4}'::jsonb, true),
    (NEW.id, 'Sciences de la nature et de la vie (SVT)', 'علوم الطبيعة والحياة', 'SVT', '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 2}'::jsonb, true),
    (NEW.id, 'Sciences physiques et technologie', 'العلوم الفيزيائية والتكنولوجيا', 'PHYSIQUE', '{"1AM": 1, "2AM": 2, "3AM": 2, "4AM": 2}'::jsonb, true),
    (NEW.id, 'Éducation islamique', 'التربية الإسلامية', 'ISLAM', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 2}'::jsonb, true),
    (NEW.id, 'Histoire et géographie', 'التاريخ والجغرافيا', 'HISTGEO', '{"1AM": 2, "2AM": 2, "3AM": 2, "4AM": 3}'::jsonb, true),
    (NEW.id, 'Éducation civique', 'التربية المدنية', 'CIVIQUE', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb, true),
    (NEW.id, 'Éducation artistique (arts plastiques ou musique)', 'التربية التشكيلية أو الموسيقية', 'ARTS', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb, true),
    (NEW.id, 'Éducation physique et sportive (EPS)', 'التربية البدنية والرياضية', 'EPS', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb, true),
    (NEW.id, 'Informatique', 'الإعلام الآلي', 'INFO', '{"1AM": 1, "2AM": 1, "3AM": 1, "4AM": 1}'::jsonb, true)
  ON CONFLICT DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically add default subjects when a new school is created
DROP TRIGGER IF EXISTS trigger_create_default_subjects ON schools;

CREATE TRIGGER trigger_create_default_subjects
  AFTER INSERT ON schools
  FOR EACH ROW
  EXECUTE FUNCTION create_default_subjects_for_school();