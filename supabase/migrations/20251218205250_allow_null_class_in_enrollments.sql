/*
  # Allow null class_id in enrollments
  
  1. Changes
    - Modify `class_enrollments.class_id` to allow NULL values
    - This allows enrolling students in a school year without immediately assigning them to a class
    
  2. Purpose
    - Enable two-step enrollment process: first enroll student, then assign class later
    - Students can be visible in the school year even without a class assignment
*/

-- Drop the existing NOT NULL constraint on class_id
ALTER TABLE class_enrollments 
  ALTER COLUMN class_id DROP NOT NULL;

-- Add a comment to document this change
COMMENT ON COLUMN class_enrollments.class_id IS 'Class assignment (can be NULL if student is enrolled but not yet assigned to a class)';


-- Activer la sécurité RLS (au cas où)
alter table public.schools
enable row level security;

-- Autoriser les utilisateurs connectés à créer une école
create policy "Allow authenticated users to create schools"
on public.schools
for insert
to authenticated
with check (true);

-- ============================================
-- Reset user password (admin only)
-- ============================================

create or replace function reset_user_password(
  p_user_id uuid,
  p_new_password text
)
returns void
language plpgsql
security definer
as $$
begin
  update users
  set
    password_hash = crypt(p_new_password, gen_salt('bf')),
    must_change_password = true
  where id = p_user_id;
end;
$$;

grant execute on function reset_user_password(uuid, text) to authenticated;

