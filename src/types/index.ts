import type { Database } from './database';

export type School = Database['public']['Tables']['schools']['Row'];
export type User = Database['public']['Tables']['users']['Row'];
export type Class = Database['public']['Tables']['classes']['Row'];
export type Subject = Database['public']['Tables']['subjects']['Row'];
export type ClassSubject = Database['public']['Tables']['class_subjects']['Row'];
export type TeacherAssignment = Database['public']['Tables']['teacher_assignments']['Row'];
export type Student = Database['public']['Tables']['students']['Row'];
export type ParentStudent = Database['public']['Tables']['parent_students']['Row'];
export type Grade = Database['public']['Tables']['grades']['Row'];
export type Attendance = Database['public']['Tables']['attendances']['Row'];
export type AttendanceJustification = Database['public']['Tables']['attendance_justifications']['Row'];
export type Assignment = Database['public']['Tables']['assignments']['Row'];
export type AssignmentClass = Database['public']['Tables']['assignment_classes']['Row'];
export type AssignmentSubmission = Database['public']['Tables']['assignment_submissions']['Row'];
export type Schedule = Database['public']['Tables']['schedules']['Row'];
export type Notification = Database['public']['Tables']['notifications']['Row'];

export type UserRole = User['role'];

export interface StudentWithUser extends Student {
  user: User;
}

export interface GradeWithDetails extends Grade {
  subject: Subject;
  teacher: User;
}

export interface AttendanceWithDetails extends Attendance {
  subject: Subject | null;
  justification: AttendanceJustification | null;
}

export interface AssignmentWithDetails extends Assignment {
  subject: Subject;
  teacher: User;
  classes: Class[];
}

export interface SubmissionWithStudent extends AssignmentSubmission {
  student: StudentWithUser;
}

export interface ScheduleWithDetails extends Schedule {
  subject: Subject;
  teacher: User;
  class: Class;
}

export interface AverageCalculation {
  subject_id: string;
  subject_name: string;
  average: number;
  coefficient: number;
}

export interface StudentStats {
  overall_average: number;
  rank: number;
  total_students: number;
  mention: string;
  subject_averages: AverageCalculation[];
  total_absences: number;
  justified_absences: number;
  unjustified_absences: number;
}
