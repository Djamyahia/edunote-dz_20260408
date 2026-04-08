/*
  # Drop duplicate indexes

  ## Summary
  Removes duplicate indexes that are identical to existing ones.
  Keeping only one of each pair reduces storage and write overhead.

  - Drop idx_announcements_school_year (duplicate of idx_announcements_school_year_id)
  - Drop idx_messages_school_year (duplicate of idx_messages_school_year_id)
*/

DROP INDEX IF EXISTS public.idx_announcements_school_year;
DROP INDEX IF EXISTS public.idx_messages_school_year;
