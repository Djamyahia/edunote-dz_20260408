/*
  # EduNote DZ - Complete Database Schema
  
  ## Overview
  Complete Pronote-like system for Algerian schools with multi-school support.
  
  ## New Tables
  
  ### Core Tables
  1. **schools** - Educational establishments
     - `id` (uuid, primary key)
     - `name` (text) - School name
     - `name_ar` (text) - Arabic name
     - `city` (text)
     - `wilaya` (text) - Algerian province
     - `address` (text)
     - `phone` (text)
     - `email` (text)
     - `created_at` (timestamptz)
  
  2. **users** - All user accounts (admin, teachers, students, parents)
     - `id` (uuid, primary key)
     - `school_id` (uuid, foreign key) - School isolation
     - `username` (text, unique) - Login identifier (e.g., ELEVE2024001)
     - `email` (text)
     - `phone` (text)
     - `password_hash` (text)
     - `role` (text) - 'admin', 'teacher', 'student', 'parent'
     - `first_name` (text)
     - `last_name` (text)
     - `first_name_ar` (text)
     - `last_name_ar` (text)
     - `is_active` (boolean) - Account activated
     - `must_change_password` (boolean) - First login flag
     - `avatar_url` (text)
     - `created_at` (timestamptz)
     - `last_login` (timestamptz)
  
  3. **classes** - School classes
     - `id` (uuid, primary key)
     - `school_id` (uuid, foreign key)
     - `name` (text) - e.g., "3ème Année Moyenne A"
     - `name_ar` (text)
     - `level` (text) - e.g., "3AM", "1AS"
     - `capacity` (integer)
     - `main_teacher_id` (uuid, foreign key) - Professor principal
     - `academic_year` (text) - e.g., "2024-2025"
     - `created_at` (timestamptz)
  
  4. **subjects** - Academic subjects
     - `id` (uuid, primary key)
     - `school_id` (uuid, foreign key)
     - `name` (text) - e.g., "Mathématiques"
     - `name_ar` (text)
     - `code` (text) - e.g., "MATH"
     - `color` (text) - For UI display
     - `created_at` (timestamptz)
  
  5. **class_subjects** - Subjects assigned to classes with coefficients
     - `id` (uuid, primary key)
     - `class_id` (uuid, foreign key)
     - `subject_id` (uuid, foreign key)
     - `coefficient` (integer) - Subject weight for average calculation
     - `created_at` (timestamptz)
  
  6. **teacher_assignments** - Teachers assigned to teach subjects in classes
     - `id` (uuid, primary key)
     - `teacher_id` (uuid, foreign key)
     - `class_id` (uuid, foreign key)
     - `subject_id` (uuid, foreign key)
     - `created_at` (timestamptz)
  
  ### Student-Specific Tables
  
  7. **students** - Student-specific data
     - `id` (uuid, primary key, references users)
     - `class_id` (uuid, foreign key)
     - `date_of_birth` (date)
     - `place_of_birth` (text)
     - `place_of_birth_ar` (text)
     - `gender` (text) - 'M' or 'F'
     - `enrollment_date` (date)
     - `student_number` (text) - Internal school number
     - `created_at` (timestamptz)
  
  8. **parent_students** - Parent-child relationships (supports siblings)
     - `id` (uuid, primary key)
     - `parent_id` (uuid, foreign key)
     - `student_id` (uuid, foreign key)
     - `relationship` (text) - 'father', 'mother', 'guardian'
     - `created_at` (timestamptz)
  
  ### Academic Data Tables
  
  9. **grades** - Student grades/notes
     - `id` (uuid, primary key)
     - `student_id` (uuid, foreign key)
     - `subject_id` (uuid, foreign key)
     - `class_id` (uuid, foreign key)
     - `teacher_id` (uuid, foreign key)
     - `title` (text) - e.g., "Contrôle Chapitre 5"
     - `grade_value` (numeric) - Grade out of 20
     - `coefficient` (integer) - Weight of this specific grade
     - `grade_type` (text) - 'test', 'exam', 'homework', 'oral'
     - `date` (date)
     - `comment` (text)
     - `trimester` (integer) - 1, 2, or 3
     - `created_at` (timestamptz)
  
  10. **attendances** - Attendance records (absences)
      - `id` (uuid, primary key)
      - `student_id` (uuid, foreign key)
      - `class_id` (uuid, foreign key)
      - `subject_id` (uuid, foreign key)
      - `teacher_id` (uuid, foreign key) - Who recorded it
      - `date` (date)
      - `period` (text) - e.g., "08:00-09:00"
      - `status` (text) - 'present', 'absent', 'late', 'excused'
      - `justification_status` (text) - 'none', 'pending', 'approved', 'rejected'
      - `created_at` (timestamptz)
  
  11. **attendance_justifications** - Absence justifications
      - `id` (uuid, primary key)
      - `attendance_id` (uuid, foreign key)
      - `submitted_by` (uuid, foreign key) - Parent or student who submitted
      - `reason` (text) - 'illness', 'medical', 'family', 'other'
      - `description` (text)
      - `document_url` (text) - URL to uploaded certificate
      - `status` (text) - 'pending', 'approved', 'rejected'
      - `reviewed_by` (uuid, foreign key) - Admin who reviewed
      - `reviewed_at` (timestamptz)
      - `created_at` (timestamptz)
  
  12. **assignments** - Homework/devoirs assigned by teachers
      - `id` (uuid, primary key)
      - `teacher_id` (uuid, foreign key)
      - `subject_id` (uuid, foreign key)
      - `title` (text)
      - `description` (text)
      - `document_url` (text) - Attached files
      - `due_date` (timestamptz)
      - `max_points` (integer) - Usually 20
      - `notify_students` (boolean)
      - `notify_parents` (boolean)
      - `created_at` (timestamptz)
  
  13. **assignment_classes** - Many-to-many: assignments for multiple classes
      - `id` (uuid, primary key)
      - `assignment_id` (uuid, foreign key)
      - `class_id` (uuid, foreign key)
      - `created_at` (timestamptz)
  
  14. **assignment_submissions** - Student homework submissions
      - `id` (uuid, primary key)
      - `assignment_id` (uuid, foreign key)
      - `student_id` (uuid, foreign key)
      - `submitted_at` (timestamptz)
      - `document_url` (text)
      - `comment` (text) - Student's comment
      - `grade` (numeric) - Grade received (nullable until corrected)
      - `teacher_comment` (text)
      - `corrected_at` (timestamptz)
      - `status` (text) - 'submitted', 'late', 'corrected'
      - `created_at` (timestamptz)
  
  15. **schedules** - School timetable (emploi du temps)
      - `id` (uuid, primary key)
      - `class_id` (uuid, foreign key)
      - `subject_id` (uuid, foreign key)
      - `teacher_id` (uuid, foreign key)
      - `day_of_week` (integer) - 0=Sunday, 1=Monday, etc.
      - `start_time` (time)
      - `end_time` (time)
      - `room` (text) - Classroom number
      - `created_at` (timestamptz)
  
  16. **notifications** - Real-time notifications
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key) - Recipient
      - `type` (text) - 'grade', 'absence', 'assignment', 'general'
      - `title` (text)
      - `message` (text)
      - `link` (text) - Deep link to related content
      - `read` (boolean)
      - `created_at` (timestamptz)
  
  ## Security
  - RLS enabled on all tables
  - Users can only access data from their school
  - Students/Parents can only see their own data
  - Teachers can see their assigned classes
  - Admins can see all data in their school
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create schools table
CREATE TABLE IF NOT EXISTS schools (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  name_ar text,
  city text NOT NULL,
  wilaya text NOT NULL,
  address text,
  phone text,
  email text,
  created_at timestamptz DEFAULT now()
);

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  email text,
  phone text,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'teacher', 'student', 'parent')),
  first_name text NOT NULL,
  last_name text NOT NULL,
  first_name_ar text,
  last_name_ar text,
  is_active boolean DEFAULT false,
  must_change_password boolean DEFAULT true,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  last_login timestamptz
);

-- Create index on username for fast login
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_school_role ON users(school_id, role);

-- Create classes table
CREATE TABLE IF NOT EXISTS classes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  name_ar text,
  level text NOT NULL,
  capacity integer DEFAULT 30,
  main_teacher_id uuid REFERENCES users(id) ON DELETE SET NULL,
  academic_year text NOT NULL DEFAULT '2024-2025',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_classes_school ON classes(school_id);

-- Create subjects table
CREATE TABLE IF NOT EXISTS subjects (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  name_ar text,
  code text NOT NULL,
  color text DEFAULT '#2563eb',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subjects_school ON subjects(school_id);

-- Create class_subjects table
CREATE TABLE IF NOT EXISTS class_subjects (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  coefficient integer NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  UNIQUE(class_id, subject_id)
);

-- Create teacher_assignments table
CREATE TABLE IF NOT EXISTS teacher_assignments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(teacher_id, class_id, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_teacher_assignments_teacher ON teacher_assignments(teacher_id);

-- Create students table
CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  class_id uuid REFERENCES classes(id) ON DELETE SET NULL,
  date_of_birth date,
  place_of_birth text,
  place_of_birth_ar text,
  gender text CHECK (gender IN ('M', 'F')),
  enrollment_date date DEFAULT CURRENT_DATE,
  student_number text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);

-- Create parent_students table
CREATE TABLE IF NOT EXISTS parent_students (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  relationship text DEFAULT 'parent',
  created_at timestamptz DEFAULT now(),
  UNIQUE(parent_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_parent_students_parent ON parent_students(parent_id);
CREATE INDEX IF NOT EXISTS idx_parent_students_student ON parent_students(student_id);

-- Create grades table
CREATE TABLE IF NOT EXISTS grades (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  grade_value numeric(4,2) NOT NULL CHECK (grade_value >= 0 AND grade_value <= 20),
  coefficient integer NOT NULL DEFAULT 1,
  grade_type text DEFAULT 'test',
  date date NOT NULL DEFAULT CURRENT_DATE,
  comment text,
  trimester integer NOT NULL CHECK (trimester IN (1, 2, 3)),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_grades_student ON grades(student_id);
CREATE INDEX IF NOT EXISTS idx_grades_class ON grades(class_id);

-- Create attendances table
CREATE TABLE IF NOT EXISTS attendances (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  teacher_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  period text NOT NULL,
  status text NOT NULL DEFAULT 'absent' CHECK (status IN ('present', 'absent', 'late', 'excused')),
  justification_status text DEFAULT 'none' CHECK (justification_status IN ('none', 'pending', 'approved', 'rejected')),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_attendances_student ON attendances(student_id);
CREATE INDEX IF NOT EXISTS idx_attendances_date ON attendances(date);

-- Create attendance_justifications table
CREATE TABLE IF NOT EXISTS attendance_justifications (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  attendance_id uuid NOT NULL REFERENCES attendances(id) ON DELETE CASCADE,
  submitted_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason text NOT NULL,
  description text,
  document_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_justifications_attendance ON attendance_justifications(attendance_id);
CREATE INDEX IF NOT EXISTS idx_justifications_status ON attendance_justifications(status);

-- Create assignments table
CREATE TABLE IF NOT EXISTS assignments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  document_url text,
  due_date timestamptz NOT NULL,
  max_points integer DEFAULT 20,
  notify_students boolean DEFAULT true,
  notify_parents boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_assignments_teacher ON assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_assignments_due_date ON assignments(due_date);

-- Create assignment_classes table
CREATE TABLE IF NOT EXISTS assignment_classes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(assignment_id, class_id)
);

-- Create assignment_submissions table
CREATE TABLE IF NOT EXISTS assignment_submissions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  submitted_at timestamptz DEFAULT now(),
  document_url text,
  comment text,
  grade numeric(4,2) CHECK (grade IS NULL OR (grade >= 0 AND grade <= 20)),
  teacher_comment text,
  corrected_at timestamptz,
  status text DEFAULT 'submitted' CHECK (status IN ('submitted', 'late', 'corrected')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(assignment_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_submissions_assignment ON assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON assignment_submissions(student_id);

-- Create schedules table
CREATE TABLE IF NOT EXISTS schedules (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day_of_week integer NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  room text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_schedules_class ON schedules(class_id);
CREATE INDEX IF NOT EXISTS idx_schedules_teacher ON schedules(teacher_id);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  link text,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at);

-- Enable Row Level Security on all tables
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE parent_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_justifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for schools (public read for login page)
CREATE POLICY "Anyone can view schools"
  ON schools FOR SELECT
  USING (true);

-- RLS Policies for users (complex - depends on role)
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Admins can view all users in their school"
  ON users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users admin
      WHERE admin.id = auth.uid()
      AND admin.role = 'admin'
      AND admin.school_id = users.school_id
    )
  );

CREATE POLICY "Teachers can view users in their school"
  ON users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users teacher
      WHERE teacher.id = auth.uid()
      AND teacher.role = 'teacher'
      AND teacher.school_id = users.school_id
    )
  );

CREATE POLICY "Students can view teachers in their school"
  ON users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users student
      WHERE student.id = auth.uid()
      AND student.role = 'student'
      AND student.school_id = users.school_id
      AND users.role IN ('teacher', 'admin')
    )
  );

CREATE POLICY "Parents can view their children and school staff"
  ON users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users parent
      WHERE parent.id = auth.uid()
      AND parent.role = 'parent'
      AND parent.school_id = users.school_id
    )
  );

-- Admin can insert/update/delete users in their school
CREATE POLICY "Admins can insert users"
  ON users FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users admin
      WHERE admin.id = auth.uid()
      AND admin.role = 'admin'
      AND admin.school_id = users.school_id
    )
  );

CREATE POLICY "Admins can update users"
  ON users FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users admin
      WHERE admin.id = auth.uid()
      AND admin.role = 'admin'
      AND admin.school_id = users.school_id
    )
  );

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  USING (id = auth.uid());

-- RLS for classes
CREATE POLICY "Users can view classes in their school"
  ON classes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = classes.school_id
    )
  );

CREATE POLICY "Admins can manage classes"
  ON classes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.school_id = classes.school_id
    )
  );

-- RLS for subjects
CREATE POLICY "Users can view subjects in their school"
  ON subjects FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.school_id = subjects.school_id
    )
  );

CREATE POLICY "Admins can manage subjects"
  ON subjects FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.school_id = subjects.school_id
    )
  );

-- RLS for class_subjects
CREATE POLICY "Users can view class subjects in their school"
  ON class_subjects FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM classes
      JOIN users ON users.school_id = classes.school_id
      WHERE users.id = auth.uid()
      AND classes.id = class_subjects.class_id
    )
  );

CREATE POLICY "Admins can manage class subjects"
  ON class_subjects FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM classes
      JOIN users ON users.school_id = classes.school_id AND users.role = 'admin'
      WHERE users.id = auth.uid()
      AND classes.id = class_subjects.class_id
    )
  );

-- RLS for teacher_assignments
CREATE POLICY "Users can view teacher assignments in their school"
  ON teacher_assignments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      JOIN classes ON classes.id = teacher_assignments.class_id
      WHERE users.id = auth.uid()
      AND users.school_id = classes.school_id
    )
  );

CREATE POLICY "Admins can manage teacher assignments"
  ON teacher_assignments FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      JOIN classes ON classes.id = teacher_assignments.class_id
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.school_id = classes.school_id
    )
  );

-- RLS for students
CREATE POLICY "Students can view own data"
  ON students FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Parents can view their children"
  ON students FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
      AND parent_students.student_id = students.id
    )
  );

CREATE POLICY "Teachers can view students in their classes"
  ON students FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM teacher_assignments
      WHERE teacher_assignments.teacher_id = auth.uid()
      AND teacher_assignments.class_id = students.class_id
    )
  );

CREATE POLICY "Admins can manage students"
  ON students FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users student_user
      JOIN users admin ON admin.school_id = student_user.school_id
      WHERE admin.id = auth.uid()
      AND admin.role = 'admin'
      AND student_user.id = students.id
    )
  );

-- RLS for parent_students
CREATE POLICY "Parents can view their relationships"
  ON parent_students FOR SELECT
  USING (parent_id = auth.uid());

CREATE POLICY "Students can view their parent relationships"
  ON parent_students FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Admins can manage parent-student relationships"
  ON parent_students FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users parent
      JOIN users admin ON admin.school_id = parent.school_id
      WHERE admin.id = auth.uid()
      AND admin.role = 'admin'
      AND parent.id = parent_students.parent_id
    )
  );

-- RLS for grades
CREATE POLICY "Students can view own grades"
  ON grades FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Parents can view their children's grades"
  ON grades FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
      AND parent_students.student_id = grades.student_id
    )
  );

CREATE POLICY "Teachers can view and manage grades for their classes"
  ON grades FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM teacher_assignments
      WHERE teacher_assignments.teacher_id = auth.uid()
      AND teacher_assignments.class_id = grades.class_id
      AND teacher_assignments.subject_id = grades.subject_id
    )
  );

CREATE POLICY "Teachers can insert grades for their classes"
  ON grades FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM teacher_assignments
      WHERE teacher_assignments.teacher_id = auth.uid()
      AND teacher_assignments.class_id = grades.class_id
      AND teacher_assignments.subject_id = grades.subject_id
    )
  );

CREATE POLICY "Teachers can update their own grades"
  ON grades FOR UPDATE
  USING (teacher_id = auth.uid());

CREATE POLICY "Admins can view all grades in their school"
  ON grades FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users admin
      JOIN classes ON classes.id = grades.class_id
      WHERE admin.id = auth.uid()
      AND admin.role = 'admin'
      AND admin.school_id = classes.school_id
    )
  );

-- RLS for attendances
CREATE POLICY "Students can view own attendance"
  ON attendances FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Parents can view their children's attendance"
  ON attendances FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
      AND parent_students.student_id = attendances.student_id
    )
  );

CREATE POLICY "Teachers can manage attendance for their classes"
  ON attendances FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM teacher_assignments
      WHERE teacher_assignments.teacher_id = auth.uid()
      AND teacher_assignments.class_id = attendances.class_id
    )
  );

CREATE POLICY "Admins can view all attendance in their school"
  ON attendances FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users admin
      JOIN classes ON classes.id = attendances.class_id
      WHERE admin.id = auth.uid()
      AND admin.role = 'admin'
      AND admin.school_id = classes.school_id
    )
  );

-- RLS for attendance_justifications
CREATE POLICY "Students and parents can view their justifications"
  ON attendance_justifications FOR SELECT
  USING (
    submitted_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM attendances
      WHERE attendances.id = attendance_justifications.attendance_id
      AND attendances.student_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM attendances
      JOIN parent_students ON parent_students.student_id = attendances.student_id
      WHERE attendances.id = attendance_justifications.attendance_id
      AND parent_students.parent_id = auth.uid()
    )
  );

CREATE POLICY "Students and parents can submit justifications"
  ON attendance_justifications FOR INSERT
  WITH CHECK (
    submitted_by = auth.uid() AND
    EXISTS (
      SELECT 1 FROM attendances
      JOIN users ON users.id = auth.uid()
      WHERE attendances.id = attendance_justifications.attendance_id
      AND (
        attendances.student_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM parent_students
          WHERE parent_students.parent_id = auth.uid()
          AND parent_students.student_id = attendances.student_id
        )
      )
    )
  );

CREATE POLICY "Admins can manage all justifications in their school"
  ON attendance_justifications FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users admin
      JOIN attendances ON attendances.id = attendance_justifications.attendance_id
      JOIN classes ON classes.id = attendances.class_id
      WHERE admin.id = auth.uid()
      AND admin.role = 'admin'
      AND admin.school_id = classes.school_id
    )
  );

-- RLS for assignments
CREATE POLICY "Teachers can manage their own assignments"
  ON assignments FOR ALL
  USING (teacher_id = auth.uid());

CREATE POLICY "Students can view assignments for their class"
  ON assignments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM assignment_classes
      JOIN students ON students.class_id = assignment_classes.class_id
      WHERE students.id = auth.uid()
      AND assignment_classes.assignment_id = assignments.id
    )
  );

CREATE POLICY "Parents can view their children's assignments"
  ON assignments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM assignment_classes
      JOIN students ON students.class_id = assignment_classes.class_id
      JOIN parent_students ON parent_students.student_id = students.id
      WHERE parent_students.parent_id = auth.uid()
      AND assignment_classes.assignment_id = assignments.id
    )
  );

-- RLS for assignment_classes
CREATE POLICY "Users can view assignment_classes in their context"
  ON assignment_classes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.id = assignment_classes.assignment_id
      AND (
        assignments.teacher_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM students
          WHERE students.id = auth.uid()
          AND students.class_id = assignment_classes.class_id
        ) OR
        EXISTS (
          SELECT 1 FROM students
          JOIN parent_students ON parent_students.student_id = students.id
          WHERE parent_students.parent_id = auth.uid()
          AND students.class_id = assignment_classes.class_id
        )
      )
    )
  );

CREATE POLICY "Teachers can manage their assignment_classes"
  ON assignment_classes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.id = assignment_classes.assignment_id
      AND assignments.teacher_id = auth.uid()
    )
  );

-- RLS for assignment_submissions
CREATE POLICY "Students can manage their own submissions"
  ON assignment_submissions FOR ALL
  USING (student_id = auth.uid());

CREATE POLICY "Teachers can view and grade submissions for their assignments"
  ON assignment_submissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.id = assignment_submissions.assignment_id
      AND assignments.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Teachers can update submissions for grading"
  ON assignment_submissions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.id = assignment_submissions.assignment_id
      AND assignments.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Parents can view their children's submissions"
  ON assignment_submissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
      AND parent_students.student_id = assignment_submissions.student_id
    )
  );

-- RLS for schedules
CREATE POLICY "Users can view schedules in their school"
  ON schedules FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM classes
      JOIN users ON users.school_id = classes.school_id
      WHERE users.id = auth.uid()
      AND classes.id = schedules.class_id
    )
  );

CREATE POLICY "Admins can manage schedules"
  ON schedules FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM classes
      JOIN users ON users.school_id = classes.school_id AND users.role = 'admin'
      WHERE users.id = auth.uid()
      AND classes.id = schedules.class_id
    )
  );

-- RLS for notifications
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE
  USING (user_id = auth.uid());

-- Anyone can insert notifications (for system-generated notifications)
CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);