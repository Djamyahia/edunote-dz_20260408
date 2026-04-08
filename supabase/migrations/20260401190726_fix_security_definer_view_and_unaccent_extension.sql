/*
  # Fix Security Definer View and Unaccent Extension

  ## Summary
  1. Fixes the `student_current_classes` view by explicitly setting `security_invoker = true`
     so it runs with the caller's privileges instead of the owner's privileges.
  2. Moves the `unaccent` extension from the `public` schema to the `extensions` schema
     to avoid polluting the public namespace with extension functions.

  ## Changes

  ### 1. student_current_classes view
  - Recreated with `security_invoker = true`
  - The view joins students, class_enrollments, school_years, and classes
  - No functional changes — only the security context changes

  ### 2. unaccent extension
  - Dropped from `public` schema and reinstalled in `extensions` schema
  - The `generate_username` function already references `unaccent()` which will now
    resolve via the search_path (public, extensions)

  ## Security Notes
  - SECURITY INVOKER views respect the caller's RLS policies, which is the correct behavior
  - Extensions in the public schema can be exploited if an attacker can create objects
    in the public schema; moving to extensions schema mitigates this
*/

-- 1. Fix student_current_classes view: recreate with security_invoker = true
DROP VIEW IF EXISTS public.student_current_classes;

CREATE VIEW public.student_current_classes
  WITH (security_invoker = true)
AS
  SELECT
    s.id AS student_id,
    ce.class_id,
    ce.school_year_id,
    sy.name AS school_year_name,
    sy.is_active,
    c.name AS class_name,
    c.level AS class_level,
    ce.enrolled_at
  FROM students s
  LEFT JOIN class_enrollments ce ON s.id = ce.student_id
  LEFT JOIN school_years sy ON ce.school_year_id = sy.id
  LEFT JOIN classes c ON ce.class_id = c.id;

-- 2. Move unaccent extension from public to extensions schema
-- First ensure the extensions schema exists (it does in Supabase by default)
CREATE SCHEMA IF NOT EXISTS extensions;

-- Drop and recreate unaccent in extensions schema
DROP EXTENSION IF EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS unaccent SCHEMA extensions;
