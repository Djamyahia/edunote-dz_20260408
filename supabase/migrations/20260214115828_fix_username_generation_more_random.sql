/*
  # Fix username generation to be more random and globally unique

  1. Changes
    - Update `generate_username` function to check global uniqueness (not just per school)
    - Use larger random numbers (100000-999999) instead of sequential counters
    - This prevents username collisions across different schools when students have identical names

  2. Security
    - No changes to RLS policies
    - Maintains existing username uniqueness constraint
*/

CREATE OR REPLACE FUNCTION generate_username(
  p_first_name text,
  p_last_name text,
  p_school_id uuid
)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_base_username text;
  v_username text;
  v_random_suffix integer;
  v_exists boolean;
  v_attempt_count integer := 0;
  v_max_attempts integer := 50;
BEGIN
  -- Create base username from first letter of first name + last name
  v_base_username := lower(
    substring(unaccent(p_first_name) from 1 for 1) || 
    regexp_replace(unaccent(p_last_name), '[^a-zA-Z0-9]', '', 'g')
  );
  
  -- Try to find a unique username with random suffix
  LOOP
    -- Generate random number between 100000 and 999999
    v_random_suffix := 100000 + floor(random() * 900000)::integer;
    v_username := v_base_username || v_random_suffix::text;
    
    -- Check if username exists GLOBALLY (not just in school)
    SELECT EXISTS(
      SELECT 1 FROM users 
      WHERE username = v_username
    ) INTO v_exists;
    
    -- Exit if username is unique
    EXIT WHEN NOT v_exists;
    
    v_attempt_count := v_attempt_count + 1;
    
    -- Safety check to prevent infinite loop
    IF v_attempt_count >= v_max_attempts THEN
      -- Fallback: use timestamp-based unique suffix
      v_username := v_base_username || extract(epoch from now())::bigint::text;
      EXIT;
    END IF;
  END LOOP;
  
  RETURN v_username;
END;
$$;