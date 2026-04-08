/*
  # Add get_announcements function

  ## Purpose
  The announcements SELECT RLS policies use auth.uid() which may be null
  when using the custom login system. This SECURITY DEFINER function
  bypasses RLS and validates access by user ID directly.

  ## Function
  - `get_announcements(p_user_id, p_school_id, p_school_year_id)`: Returns
    published announcements for a given school year, filtering by target audience
    and class based on the user's role. Admins and teachers see all announcements
    in their school. Students/parents see only those targeted at their role/class.
*/

CREATE OR REPLACE FUNCTION public.get_announcements(
  p_user_id uuid,
  p_school_id uuid,
  p_school_year_id uuid
)
RETURNS TABLE (
  id uuid,
  title text,
  content text,
  created_at timestamptz,
  author_first_name text,
  author_last_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_user_school_id uuid;
BEGIN
  SELECT role, school_id INTO v_role, v_user_school_id
  FROM public.users
  WHERE users.id = p_user_id;

  IF v_user_school_id IS NULL OR v_user_school_id != p_school_id THEN
    RETURN;
  END IF;

  IF v_role IN ('admin', 'teacher') THEN
    RETURN QUERY
      SELECT
        a.id,
        a.title,
        a.content,
        a.created_at,
        u.first_name AS author_first_name,
        u.last_name AS author_last_name
      FROM public.announcements a
      JOIN public.users u ON u.id = a.author_id
      WHERE a.school_id = p_school_id
        AND a.school_year_id = p_school_year_id
        AND a.published = true
      ORDER BY a.created_at DESC;

  ELSIF v_role = 'student' THEN
    RETURN QUERY
      SELECT
        a.id,
        a.title,
        a.content,
        a.created_at,
        u.first_name AS author_first_name,
        u.last_name AS author_last_name
      FROM public.announcements a
      JOIN public.users u ON u.id = a.author_id
      WHERE a.school_id = p_school_id
        AND a.school_year_id = p_school_year_id
        AND a.published = true
        AND 'students' = ANY(a.target_audience)
        AND (
          a.target_class_id IS NULL
          OR EXISTS (
            SELECT 1 FROM public.class_enrollments ce
            WHERE ce.student_id = p_user_id
              AND ce.class_id = a.target_class_id
              AND ce.school_year_id = p_school_year_id
          )
        )
      ORDER BY a.created_at DESC;

  ELSIF v_role = 'parent' THEN
    RETURN QUERY
      SELECT
        a.id,
        a.title,
        a.content,
        a.created_at,
        u.first_name AS author_first_name,
        u.last_name AS author_last_name
      FROM public.announcements a
      JOIN public.users u ON u.id = a.author_id
      WHERE a.school_id = p_school_id
        AND a.school_year_id = p_school_year_id
        AND a.published = true
        AND 'parents' = ANY(a.target_audience)
        AND (
          a.target_class_id IS NULL
          OR EXISTS (
            SELECT 1 FROM public.parent_students ps
            JOIN public.class_enrollments ce ON ce.student_id = ps.student_id
            WHERE ps.parent_id = p_user_id
              AND ce.class_id = a.target_class_id
              AND ce.school_year_id = p_school_year_id
          )
        )
      ORDER BY a.created_at DESC;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_announcements(uuid, uuid, uuid) TO authenticated, anon;
