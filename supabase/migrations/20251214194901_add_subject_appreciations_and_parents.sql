/*
  # Add subject appreciations and parents system
  
  1. New Tables
    - `subject_appreciations`
      - Links teacher appreciations to specific subjects on report cards
      - Each teacher can add appreciation for their subject
      - `id` (uuid, primary key)
      - `report_card_id` (uuid, references report_cards)
      - `subject_id` (uuid, references subjects)
      - `teacher_id` (uuid, references users)
      - `appreciation` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `parents`
      - Stores parent information linked to students
      - `id` (uuid, primary key, references users)
      - `student_id` (uuid, references students)
      - `relationship` (text) - 'father', 'mother', 'guardian'
      - `created_at` (timestamptz)
    
    - `account_activations`
      - Tracks account activation status
      - `id` (uuid, primary key)
      - `user_id` (uuid, references users)
      - `activation_code` (text, unique)
      - `is_activated` (boolean)
      - `activated_at` (timestamptz)
      - `reminder_sent_at` (timestamptz)
      - `created_at` (timestamptz)
  
  2. Security
    - Enable RLS on all new tables
    - Add policies for authenticated users based on roles
  
  3. Changes to existing tables
    - Modify report_cards to separate general appreciation (for main teacher only)
*/

CREATE TABLE IF NOT EXISTS subject_appreciations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_card_id uuid REFERENCES report_cards(id) ON DELETE CASCADE NOT NULL,
  subject_id uuid REFERENCES subjects(id) ON DELETE CASCADE NOT NULL,
  teacher_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  appreciation text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(report_card_id, subject_id)
);

ALTER TABLE subject_appreciations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can manage subject appreciations"
  ON subject_appreciations
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'teacher'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'teacher'
    )
  );

CREATE POLICY "Students and parents can view subject appreciations"
  ON subject_appreciations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('student', 'parent')
    )
  );

CREATE TABLE IF NOT EXISTS parents (
  id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  student_id uuid REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  relationship text NOT NULL CHECK (relationship IN ('father', 'mother', 'guardian')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE parents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parents can view own data"
  ON parents
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admin and teachers can manage parents"
  ON parents
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'teacher')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role IN ('admin', 'teacher')
    )
  );

CREATE TABLE IF NOT EXISTS account_activations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  activation_code text UNIQUE NOT NULL,
  is_activated boolean DEFAULT false,
  activated_at timestamptz,
  reminder_sent_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE account_activations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own activation"
  ON account_activations
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admin can manage activations"
  ON account_activations
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE INDEX IF NOT EXISTS idx_subject_appreciations_report_card ON subject_appreciations(report_card_id);
CREATE INDEX IF NOT EXISTS idx_subject_appreciations_subject ON subject_appreciations(subject_id);
CREATE INDEX IF NOT EXISTS idx_parents_student ON parents(student_id);
CREATE INDEX IF NOT EXISTS idx_account_activations_user ON account_activations(user_id);
CREATE INDEX IF NOT EXISTS idx_account_activations_code ON account_activations(activation_code);
