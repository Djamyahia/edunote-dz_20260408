export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      schools: {
        Row: {
          id: string;
          name: string;
          name_ar: string | null;
          city: string;
          wilaya: string;
          address: string | null;
          phone: string | null;
          email: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['schools']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['schools']['Insert']>;
      };
      users: {
        Row: {
          id: string;
          school_id: string;
          username: string;
          email: string | null;
          phone: string | null;
          password_hash: string;
          role: 'admin' | 'teacher' | 'student' | 'parent';
          first_name: string;
          last_name: string;
          first_name_ar: string | null;
          last_name_ar: string | null;
          is_active: boolean;
          must_change_password: boolean;
          avatar_url: string | null;
          created_at: string;
          last_login: string | null;
        };
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      classes: {
        Row: {
          id: string;
          school_id: string;
          name: string;
          name_ar: string | null;
          level: string;
          capacity: number;
          main_teacher_id: string | null;
          academic_year: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['classes']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['classes']['Insert']>;
      };
      subjects: {
        Row: {
          id: string;
          school_id: string;
          name: string;
          name_ar: string | null;
          code: string;
          color: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['subjects']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['subjects']['Insert']>;
      };
      class_subjects: {
        Row: {
          id: string;
          class_id: string;
          subject_id: string;
          coefficient: number;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['class_subjects']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['class_subjects']['Insert']>;
      };
      teacher_assignments: {
        Row: {
          id: string;
          teacher_id: string;
          class_id: string;
          subject_id: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['teacher_assignments']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['teacher_assignments']['Insert']>;
      };
      students: {
        Row: {
          id: string;
          class_id: string | null;
          date_of_birth: string | null;
          place_of_birth: string | null;
          place_of_birth_ar: string | null;
          gender: 'M' | 'F' | null;
          enrollment_date: string;
          student_number: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['students']['Row'], 'created_at'>;
        Update: Partial<Database['public']['Tables']['students']['Insert']>;
      };
      parent_students: {
        Row: {
          id: string;
          parent_id: string;
          student_id: string;
          relationship: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['parent_students']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['parent_students']['Insert']>;
      };
      grades: {
        Row: {
          id: string;
          student_id: string;
          subject_id: string;
          class_id: string;
          teacher_id: string;
          title: string;
          grade_value: number;
          coefficient: number;
          grade_type: string;
          date: string;
          comment: string | null;
          trimester: 1 | 2 | 3;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['grades']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['grades']['Insert']>;
      };
      attendances: {
        Row: {
          id: string;
          student_id: string;
          class_id: string;
          subject_id: string | null;
          teacher_id: string;
          date: string;
          period: string;
          status: 'present' | 'absent' | 'late' | 'excused';
          justification_status: 'none' | 'pending' | 'approved' | 'rejected';
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['attendances']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['attendances']['Insert']>;
      };
      attendance_justifications: {
        Row: {
          id: string;
          attendance_id: string;
          submitted_by: string;
          reason: string;
          description: string | null;
          document_url: string | null;
          status: 'pending' | 'approved' | 'rejected';
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['attendance_justifications']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['attendance_justifications']['Insert']>;
      };
      assignments: {
        Row: {
          id: string;
          teacher_id: string;
          subject_id: string;
          title: string;
          description: string | null;
          document_url: string | null;
          due_date: string;
          max_points: number;
          notify_students: boolean;
          notify_parents: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['assignments']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['assignments']['Insert']>;
      };
      assignment_classes: {
        Row: {
          id: string;
          assignment_id: string;
          class_id: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['assignment_classes']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['assignment_classes']['Insert']>;
      };
      assignment_submissions: {
        Row: {
          id: string;
          assignment_id: string;
          student_id: string;
          submitted_at: string;
          document_url: string | null;
          comment: string | null;
          grade: number | null;
          teacher_comment: string | null;
          corrected_at: string | null;
          status: 'submitted' | 'late' | 'corrected';
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['assignment_submissions']['Row'], 'id' | 'created_at' | 'submitted_at'>;
        Update: Partial<Database['public']['Tables']['assignment_submissions']['Insert']>;
      };
      schedules: {
        Row: {
          id: string;
          class_id: string;
          subject_id: string;
          teacher_id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          room: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['schedules']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['schedules']['Insert']>;
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          message: string;
          link: string | null;
          read: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>;
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
}
