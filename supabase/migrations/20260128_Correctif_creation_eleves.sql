CREATE OR REPLACE FUNCTION public.create_user_with_credentials(
  p_first_name text,
  p_last_name text,
  p_email text,
  p_school_id uuid,
  p_role text,
  p_gender text DEFAULT NULL,
  p_date_of_birth date DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_parent_first_name text DEFAULT NULL,
  p_parent_last_name text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid;
  v_username text;
  v_temp_password text;
  v_existing_parent_id uuid;
BEGIN
  -- 1. Recherche STRICTE du parent par email (en minuscules)
  SELECT id INTO v_existing_parent_id 
  FROM public.users 
  WHERE LOWER(email) = LOWER(TRIM(p_email)) 
  AND role = 'parent'
  LIMIT 1;

  -- 2. On ne crée le parent QUE s'il n'existe vraiment pas
  IF v_existing_parent_id IS NULL THEN
    v_temp_password := substring(md5(random()::text) from 1 for 8);
    -- On crée un username pour le parent
    v_username := lower(substring(p_parent_first_name from 1 for 1) || '.' || p_parent_last_name || floor(random() * 100)::text);
    
    INSERT INTO public.users (first_name, last_name, email, role, school_id, username, temporary_password)
    VALUES (p_parent_first_name, p_parent_last_name, LOWER(TRIM(p_email)), 'parent', p_school_id, v_username, v_temp_password)
    RETURNING id INTO v_existing_parent_id;
  END IF;

  -- 3. Création systématique de l'ÉLÈVE (Lui est unique)
  v_username := lower(substring(p_first_name from 1 for 1) || '.' || p_last_name || floor(random() * 1000)::text);
  v_temp_password := substring(md5(random()::text) from 1 for 8);

  INSERT INTO public.users (first_name, last_name, role, school_id, username, temporary_password, phone, address)
  VALUES (p_first_name, p_last_name, 'student', p_school_id, v_username, v_temp_password, p_phone, p_address)
  RETURNING id INTO v_user_id;

  -- 4. Liaisons techniques
  INSERT INTO public.students (id, date_of_birth, gender) 
  VALUES (v_user_id, p_date_of_birth, p_gender);

  -- 5. Lier le nouvel élève au parent (qu'il soit nouveau ou ancien)
  INSERT INTO public.parent_students (parent_id, student_id, relationship)
  VALUES (v_existing_parent_id, v_user_id, 'parent');

  RETURN jsonb_build_object(
    'id', v_user_id,
    'username', v_username,
    'temporary_password', v_temp_password
  );
END;
$$;
