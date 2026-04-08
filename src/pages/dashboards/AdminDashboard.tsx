import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, GraduationCap, School, AlertCircle, Plus, CreditCard as Edit2, Trash2, Download, Upload, FileText, Check, X, Eye, Calendar, BookOpen, Settings, BarChart3, Bell, UserPlus, FolderOpen, Save, Copy } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSchoolYear } from '../../contexts/SchoolYearContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { generateCredentialsPDF } from '../../lib/pdfGenerator';

type ViewType = 'dashboard' | 'classes' | 'teachers' | 'students' | 'parents' |
  'absences' | 'schedules' | 'subjects' | 'settings' | 'accounts';


interface Class {
  id: string;
  name: string;
  level: string;
  capacity: number;
  academic_year: string;
  main_teacher?: {
    first_name: string;
    last_name: string;
  };
  students?: { count: number }[];
}

interface Teacher {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
}

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  email: string;
  phone?: string;
  address?: string;
  class?: {
    name: string;
  };
}

interface Parent {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  relation: string;
  students?: Student[];
}

interface Subject {
  id: string;
  name: string;
  code: string;
}

interface ClassSubject {
  id: string;
  subject_id: string;
  coefficient: number;
  subject: {
    name: string;
    code: string;
  };
}

interface Justification {
  id: string;
  attendance_id: string;
  reason: string;
  document_url?: string;
  status: string;
  admin_comment?: string;
  reviewed_at?: string;
  attendance: {
    date: string;
    student: {
      users: {
        first_name: string;
        last_name: string;
      };
    };
  };
}

export default function AdminDashboard() {
  const { t, i18n } = useTranslation();
  const { user, school } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const { getLocalizedSubjectName } = useLanguage();
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    classes: 0,
    pendingJustifications: 0,
    averageGrade: 0,
    absenceRate: 0,
  });
  const [loading, setLoading] = useState(true);

  const [classes, setClasses] = useState<Class[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [parents, setParents] = useState<Parent[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [justifications, setJustifications] = useState<Justification[]>([]);
  const [schoolYears, setSchoolYears] = useState<Array<{ id: string; name: string; start_date: string; end_date: string }>>([]);

  const [showClassModal, setShowClassModal] = useState(false);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showParentModal, setShowParentModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [showJustificationModal, setShowJustificationModal] = useState(false);
  const [showSubjectsAssignModal, setShowSubjectsAssignModal] = useState(false);
  const [showDuplicateStudentsModal, setShowDuplicateStudentsModal] = useState(false);
  const [showDuplicateClassesModal, setShowDuplicateClassesModal] = useState(false);
  const [showDuplicateTeachersModal, setShowDuplicateTeachersModal] = useState(false);

  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editingParent, setEditingParent] = useState<Parent | null>(null);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [selectedJustification, setSelectedJustification] = useState<Justification | null>(null);
  const [selectedClassForSubjects, setSelectedClassForSubjects] = useState<string | null>(null);

  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('');

  const [classForm, setClassForm] = useState({
    name: '',
    level: '',
    capacity: 30,
    main_teacher_id: '',
    academic_year: '2024-2025',
    school_year_id: '',
  });

  const [teacherForm, setTeacherForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    subject_ids: [] as string[],
    class_ids: [] as string[],
  });

  const [studentForm, setStudentForm] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'M',
    email: '',
    phone: '',
    address: '',
    class_id: '',
    parent_email: '',
  });

  const [parentForm, setParentForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    relation: 'father',
    student_ids: [] as string[],
  });

  const [subjectForm, setSubjectForm] = useState({
    name: '',
    name_ar: '',
    code: '',
  });

  const [justificationReview, setJustificationReview] = useState({
    status: 'approved',
    admin_comment: '',
  });

  const [classSubjects, setClassSubjects] = useState<ClassSubject[]>([]);
  const [newClassSubject, setNewClassSubject] = useState({
    subject_id: '',
    coefficient: 1,
  });

  const [selectedStudentsForDuplication, setSelectedStudentsForDuplication] = useState<string[]>([]);
  const [selectedClassesForDuplication, setSelectedClassesForDuplication] = useState<string[]>([]);
  const [selectedTeachersForDuplication, setSelectedTeachersForDuplication] = useState<string[]>([]);
  const [targetYearForDuplication, setTargetYearForDuplication] = useState('');

  useEffect(() => {
    if (yearLoading) return;

    loadDashboardData();
    if (activeYear && !classForm.school_year_id) {
      setClassForm(prev => ({ ...prev, school_year_id: activeYear.id }));
    }
  }, [currentView, activeYear, yearLoading]);

  useEffect(() => {
    if (school) {
      loadSchoolYears();
    }
  }, [school]);

  const loadSchoolYears = async () => {
    if (!school) return;

    try {
      const { data, error } = await supabase
        .from('school_years')
        .select('id, name, start_date, end_date')
        .eq('school_id', school.id)
        .order('start_date', { ascending: false });

      if (error) {
        console.error('Error loading school years:', error);
        throw error;
      }

      console.log('School years loaded:', data);
      setSchoolYears(data || []);
    } catch (error) {
      console.error('Error loading school years:', error);
      alert('Erreur lors du chargement des années scolaires. Veuillez vérifier que vous avez créé au moins une année scolaire.');
    }
  };

  const loadDashboardData = async () => {
    if (!activeYear) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const { data: enrollmentsData } = await supabase
        .from('class_enrollments')
        .select('student_id')
        .eq('school_year_id', activeYear.id);

      const enrolledStudentIds = new Set(enrollmentsData?.map(e => e.student_id) || []);

      const { data: teachersData } = await supabase
        .from('users')
        .select('id, first_name, last_name, email, phone, username, role, is_active')
        .eq('school_id', school!.id)
        .eq('role', 'teacher');

      const { data: classesData } = await supabase
        .from('classes')
        .select(`
          id, name, level, capacity, academic_year,
          main_teacher:users!classes_main_teacher_id_fkey(first_name, last_name),
          students:class_enrollments(count)
        `)
        .eq('school_id', school!.id)
        .eq('school_year_id', activeYear.id);

      const { data: justificationsData } = await supabase
        .from('attendance_justifications')
        .select(`
          id, attendance_id, reason, document_url, status, admin_comment, reviewed_at,
          attendance:attendances(
            date,
            student:students!attendances_student_id_fkey(
              users!students_id_fkey(first_name, last_name)
            )
          )
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      const { data: gradesData } = await supabase
        .from('grades')
        .select('grade_value')
        .eq('school_year_id', activeYear.id)
        .gte('grade_value', 0);

      const avgGrade = gradesData && gradesData.length > 0
        ? gradesData.reduce((sum, g) => sum + g.grade_value, 0) / gradesData.length
        : 0;

      setStats({
        students: enrolledStudentIds.size || 0,
        teachers: teachersData?.length || 0,
        classes: classesData?.length || 0,
        pendingJustifications: justificationsData?.length || 0,
        averageGrade: avgGrade,
        absenceRate: 0,
      });

      setTeachers(teachersData || []);
      setClasses(classesData || []);
      setJustifications(justificationsData || []);

      if (currentView === 'students') {
        // First, get all student IDs enrolled in the active school year
        const { data: enrollmentsForStudents } = await supabase
          .from('class_enrollments')
          .select(`
            student_id,
            classes(name)
          `)
          .eq('school_year_id', activeYear.id);

        const studentIdsInActiveYear = enrollmentsForStudents?.map(e => e.student_id) || [];

        if (studentIdsInActiveYear.length === 0) {
          setStudents([]);
        } else {
          // Then get student details only for those enrolled in active year
          const { data: studentsFullData } = await supabase
            .from('students')
            .select(`
              id,
              date_of_birth,
              gender,
              users!students_id_fkey(id, first_name, last_name, email, phone, address, username)
            `)
            .in('id', studentIdsInActiveYear)
            .eq('users.school_id', school!.id)
            .order('users(last_name)');

          const enrollmentMapForStudents = new Map(
            enrollmentsForStudents?.map(e => [e.student_id, e.classes]) || []
          );

          setStudents(studentsFullData?.map(s => ({
            id: s.users?.id || '',
            first_name: s.users?.first_name || '',
            last_name: s.users?.last_name || '',
            email: s.users?.email || '',
            phone: s.users?.phone,
            address: s.users?.address,
            username: s.users?.username,
            date_of_birth: s.date_of_birth || '',
            gender: s.gender || 'M',
            class: enrollmentMapForStudents.get(s.id)
          })) || []);
        }
      }

      if (currentView === 'parents') {
        const { data: parentsData } = await supabase
          .from('users')
          .select(`
            id, first_name, last_name, email, phone, username, role, is_active
          `)
          .eq('school_id', school!.id)
          .eq('role', 'parent')
          .order('last_name');

        const parentsWithChildren = await Promise.all(
          (parentsData || []).map(async (parent) => {
            const { data: childrenData } = await supabase
              .from('parent_students')
              .select(`
                student:users!parent_students_student_id_fkey(id, first_name, last_name)
              `)
              .eq('parent_id', parent.id);

            return {
              ...parent,
              relation: 'parent',
              students: childrenData?.map((ps: any) => ps.student) || []
            };
          })
        );

        setParents(parentsWithChildren);
      }

      if (currentView === 'subjects') {
        const { data: subjectsData } = await supabase
          .from('subjects')
          .select('id, name, name_ar, code')
          .eq('school_id', school!.id)
          .order('name');

        setSubjects(subjectsData || []);
      }

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateCredentials = (lastName: string) => {
    const username = `${lastName.toLowerCase().replace(/\s+/g, '').slice(0, 3)}${Math.floor(Math.random() * 1000)}`;
    const password = Math.random().toString(36).slice(-8);
    return { username, password };
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classForm.school_year_id) {
      console.error('No school year selected');
      return;
    }

    // Get the school year name for academic_year field
    const selectedYear = schoolYears.find(y => y.id === classForm.school_year_id);

    try {
      const { error } = await supabase
        .from('classes')
        .insert({
          name: classForm.name,
          level: classForm.level,
          capacity: classForm.capacity,
          academic_year: selectedYear?.name || classForm.academic_year,
          school_id: school!.id,
          school_year_id: classForm.school_year_id,
          main_teacher_id: classForm.main_teacher_id || null,
        });

      if (error) throw error;

      setShowClassModal(false);
      setClassForm({ name: '', level: '', capacity: 30, main_teacher_id: '', academic_year: '2024-2025', school_year_id: activeYear?.id || '' });
      loadDashboardData();
    } catch (error) {
      console.error('Error creating class:', error);
      alert(t('admin.errors.classCreationError'));
    }
  };

  const handleUpdateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;

    try {
      const { error } = await supabase
        .from('classes')
        .update({
          name: classForm.name,
          level: classForm.level,
          capacity: classForm.capacity,
          main_teacher_id: classForm.main_teacher_id || null,
          academic_year: classForm.academic_year,
        })
        .eq('id', editingClass.id);

      if (error) throw error;

      setShowClassModal(false);
      setEditingClass(null);
      setClassForm({ name: '', level: '', capacity: 30, main_teacher_id: '', academic_year: '2024-2025', school_year_id: activeYear?.id || '' });
      loadDashboardData();
    } catch (error) {
      console.error('Error updating class:', error);
    }
  };

  const handleDeleteClass = async (classId: string) => {
    if (!confirm(t('admin.confirmations.deleteClass'))) return;

    try {
      const { error } = await supabase
        .from('classes')
        .delete()
        .eq('id', classId);

      if (error) throw error;
      loadDashboardData();
    } catch (error) {
      console.error('Error deleting class:', error);
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const credentials = generateCredentials(teacherForm.last_name);

      const { data: newTeacher, error: teacherError } = await supabase
        .from('users')
        .insert({
          school_id: school!.id,
          email: teacherForm.email,
          first_name: teacherForm.first_name,
          last_name: teacherForm.last_name,
          phone: teacherForm.phone || null,
          role: 'teacher',
          username: credentials.username,
          password_hash: credentials.password,
          is_active: true,
          must_change_password: true,
        })
        .select()
        .single();

      if (teacherError) throw teacherError;

      if (newTeacher && teacherForm.subject_ids.length > 0 && teacherForm.class_ids.length > 0) {
        const assignments = [];
        for (const subjectId of teacherForm.subject_ids) {
          for (const classId of teacherForm.class_ids) {
            assignments.push({
              teacher_id: newTeacher.id,
              subject_id: subjectId,
              class_id: classId,
            });
          }
        }

        if (assignments.length > 0) {
          const { error: assignError } = await supabase
            .from('teacher_assignments')
            .insert(assignments);

          if (assignError) console.error('Error creating assignments:', assignError);
        }
      }

      alert(t('admin.success.accountCreated', { username: credentials.username, password: credentials.password }));

      setShowTeacherModal(false);
      setTeacherForm({ first_name: '', last_name: '', email: '', phone: '', subject_ids: [], class_ids: [] });
      loadDashboardData();
    } catch (error) {
      console.error('Error creating teacher:', error);
      alert(t('admin.errors.teacherCreationError'));
    }
  };

  const handleDeleteTeacher = async (teacherId: string) => {
    if (!confirm(t('admin.confirmations.deleteTeacher'))) return;

    try {
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', teacherId);

      if (error) throw error;
      loadDashboardData();
    } catch (error) {
      console.error('Error deleting teacher:', error);
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const credentials = generateCredentials(studentForm.last_name);

      const { data: newUser, error: userError } = await supabase
        .from('users')
        .insert({
          school_id: school!.id,
          email: studentForm.email,
          first_name: studentForm.first_name,
          last_name: studentForm.last_name,
          phone: studentForm.phone || null,
          address: studentForm.address || null,
          role: 'student',
          username: credentials.username,
          password_hash: credentials.password,
          is_active: true,
          must_change_password: true,
        })
        .select()
        .single();

      if (userError) throw userError;

      if (newUser) {
        const { error: studentError } = await supabase
          .from('students')
          .insert({
            id: newUser.id,
            date_of_birth: studentForm.date_of_birth || null,
            gender: studentForm.gender,
          });

        if (studentError) throw studentError;

        // Always create an enrollment for the active school year, even without a class
        const { error: enrollError } = await supabase
          .from('class_enrollments')
          .insert({
            student_id: newUser.id,
            class_id: studentForm.class_id || null,
            school_year_id: activeYear.id,
          });

        if (enrollError) throw enrollError;

        if (studentForm.parent_email) {
          const { data: existingParent } = await supabase
            .from('users')
            .select('id')
            .eq('email', studentForm.parent_email)
            .eq('role', 'parent')
            .eq('school_id', school!.id)
            .maybeSingle();

          let parentId = existingParent?.id;

          if (!existingParent) {
            const parentCredentials = generateCredentials('parent');
            const { data: newParent, error: parentError } = await supabase
              .from('users')
              .insert({
                school_id: school!.id,
                email: studentForm.parent_email,
                first_name: 'Parent',
                last_name: `de ${studentForm.first_name}`,
                role: 'parent',
                username: parentCredentials.username,
                password_hash: parentCredentials.password,
                is_active: true,
                must_change_password: true,
              })
              .select()
              .single();

            if (parentError) throw parentError;
            parentId = newParent?.id;
          }

          if (parentId) {
            const { error: linkError } = await supabase
              .from('parent_students')
              .insert({
                parent_id: parentId,
                student_id: newUser.id,
              });

            if (linkError) throw linkError;
          }
        }

        generateCredentialsPDF({
          firstName: studentForm.first_name,
          lastName: studentForm.last_name,
          username: credentials.username,
          password: credentials.password,
          schoolName: school!.name,
        });
      }

      alert(t('admin.success.studentCreated', { username: credentials.username, password: credentials.password }));

      setShowStudentModal(false);
      setStudentForm({
        first_name: '', last_name: '', date_of_birth: '', gender: 'M',
        email: '', phone: '', address: '', class_id: '', parent_email: ''
      });
      loadDashboardData();
    } catch (error) {
      console.error('Error creating student:', error);
      alert(t('admin.errors.studentCreationError'));
    }
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    try {
      const { error: userError } = await supabase
        .from('users')
        .update({
          first_name: studentForm.first_name,
          last_name: studentForm.last_name,
          email: studentForm.email,
          phone: studentForm.phone || null,
          address: studentForm.address || null,
        })
        .eq('id', editingStudent.id);

      if (userError) throw userError;

      const { error: studentError } = await supabase
        .from('students')
        .update({
          date_of_birth: studentForm.date_of_birth || null,
          gender: studentForm.gender,
        })
        .eq('id', editingStudent.id);

      if (studentError) throw studentError;

      // Update or create enrollment with the new class (can be null)
      const { data: existingEnrollment } = await supabase
        .from('class_enrollments')
        .select('id')
        .eq('student_id', editingStudent.id)
        .eq('school_year_id', activeYear.id)
        .maybeSingle();

      if (existingEnrollment) {
        await supabase
          .from('class_enrollments')
          .update({ class_id: studentForm.class_id || null })
          .eq('id', existingEnrollment.id);
      } else {
        await supabase
          .from('class_enrollments')
          .insert({
            student_id: editingStudent.id,
            class_id: studentForm.class_id || null,
            school_year_id: activeYear.id,
            enrolled_at: new Date().toISOString()
          });
      }

      setShowStudentModal(false);
      setEditingStudent(null);
      setStudentForm({
        first_name: '', last_name: '', date_of_birth: '', gender: 'M',
        email: '', phone: '', address: '', class_id: ''
      });
      loadDashboardData();
    } catch (error) {
      console.error('Error updating student:', error);
      alert(t('admin.errors.studentUpdateError'));
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (!confirm(t('admin.confirmations.deleteStudent'))) return;

    try {
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', studentId);

      if (error) throw error;
      loadDashboardData();
    } catch (error) {
      console.error('Error deleting student:', error);
    }
  };

  const openEditStudent = (student: Student) => {
    setEditingStudent(student);
    setStudentForm({
      first_name: student.first_name,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth || '',
      gender: student.gender,
      email: student.email,
      phone: student.phone || '',
      address: student.address || '',
      class_id: student.class?.name ? classes.find(c => c.name === student.class?.name)?.id || '' : '',
      parent_email: '',
    });
    setShowStudentModal(true);
  };

  const handleCreateParent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: existingParent } = await supabase
        .from('users')
        .select('id')
        .eq('email', parentForm.email)
        .eq('role', 'parent')
        .maybeSingle();

      let parentId = existingParent?.id;

      if (!existingParent) {
        const credentials = generateCredentials(parentForm.last_name);

        const { data: newParent, error: parentError } = await supabase
          .from('users')
          .insert({
            school_id: school!.id,
            first_name: parentForm.first_name,
            last_name: parentForm.last_name,
            email: parentForm.email,
            phone: parentForm.phone || null,
            role: 'parent',
            username: credentials.username,
            password_hash: credentials.password,
          })
          .select()
          .single();

        if (parentError) throw parentError;
        parentId = newParent.id;

        alert(t('admin.success.parentCreated', { username: credentials.username, password: credentials.password }));
      }

      if (parentId && parentForm.student_ids.length > 0) {
        const links = parentForm.student_ids.map(student_id => ({
          parent_id: parentId,
          student_id: student_id,
        }));

        await supabase.from('parent_students').insert(links);
      }

      setShowParentModal(false);
      setParentForm({
        first_name: '', last_name: '', email: '', phone: '',
        relation: 'father', student_ids: []
      });
      loadDashboardData();
    } catch (error) {
      console.error('Error creating parent:', error);
      alert(t('admin.errors.parentCreationError'));
    }
  };

  const handleDeleteParent = async (parentId: string) => {
    if (!confirm(t('admin.confirmations.deleteParent'))) return;

    try {
      const { error} = await supabase
        .from('users')
        .delete()
        .eq('id', parentId);

      if (error) throw error;
      loadDashboardData();
    } catch (error) {
      console.error('Error deleting parent:', error);
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase
        .from('subjects')
        .insert({
          ...subjectForm,
          school_id: school!.id,
        });

      if (error) throw error;

      setShowSubjectModal(false);
      setSubjectForm({ name: '', name_ar: '', code: '' });
      loadDashboardData();
    } catch (error) {
      console.error('Error creating subject:', error);
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    if (!confirm(t('admin.confirmations.deleteSubject'))) return;

    try {
      const { error } = await supabase
        .from('subjects')
        .delete()
        .eq('id', subjectId);

      if (error) throw error;
      loadDashboardData();
    } catch (error) {
      console.error('Error deleting subject:', error);
    }
  };

  const handleReviewJustification = async () => {
    if (!selectedJustification) return;

    try {
      const { error } = await supabase
        .from('attendance_justifications')
        .update({
          status: justificationReview.status,
          admin_comment: justificationReview.admin_comment,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', selectedJustification.id);

      if (error) throw error;

      setShowJustificationModal(false);
      setSelectedJustification(null);
      setJustificationReview({ status: 'approved', admin_comment: '' });
      loadDashboardData();
    } catch (error) {
      console.error('Error reviewing justification:', error);
    }
  };

  const loadClassSubjects = async (classId: string) => {
    try {
      const { data } = await supabase
        .from('class_subjects')
        .select(`
          id, subject_id, coefficient,
          subject:subjects(name, code)
        `)
        .eq('class_id', classId);

      setClassSubjects(data || []);
    } catch (error) {
      console.error('Error loading class subjects:', error);
    }
  };

  const handleAddClassSubject = async () => {
    if (!selectedClassForSubjects || !newClassSubject.subject_id) return;

    try {
      const { error } = await supabase
        .from('class_subjects')
        .insert({
          class_id: selectedClassForSubjects,
          subject_id: newClassSubject.subject_id,
          coefficient: newClassSubject.coefficient,
        });

      if (error) throw error;

      setNewClassSubject({ subject_id: '', coefficient: 1 });
      loadClassSubjects(selectedClassForSubjects);
    } catch (error) {
      console.error('Error adding class subject:', error);
    }
  };

  const handleDeleteClassSubject = async (classSubjectId: string) => {
    if (!confirm(t('admin.confirmations.deleteClassSubject'))) return;

    try {
      const { error } = await supabase
        .from('class_subjects')
        .delete()
        .eq('id', classSubjectId);

      if (error) throw error;

      if (selectedClassForSubjects) {
        loadClassSubjects(selectedClassForSubjects);
      }
    } catch (error) {
      console.error('Error deleting class subject:', error);
    }
  };

  const openEditClass = (cls: Class) => {
    setEditingClass(cls);
    setClassForm({
      name: cls.name,
      level: cls.level,
      capacity: cls.capacity,
      main_teacher_id: '',
      academic_year: cls.academic_year,
    });
    setShowClassModal(true);
  };

  const openSubjectsModal = (classId: string) => {
    setSelectedClassForSubjects(classId);
    loadClassSubjects(classId);
    setShowSubjectsAssignModal(true);
  };

  const openJustificationModal = (justification: Justification) => {
    setSelectedJustification(justification);
    setShowJustificationModal(true);
  };

  const handleDuplicateStudents = async () => {
    if (!targetYearForDuplication || selectedStudentsForDuplication.length === 0) {
      alert(t('admin.duplication.selectStudentsAndYear'));
      return;
    }

    try {
      const studentsData = selectedStudentsForDuplication.map(studentId => {
        const student = students.find(s => s.id === studentId);
        return {
          first_name: student?.first_name,
          last_name: student?.last_name,
          date_of_birth: student?.date_of_birth,
          gender: student?.gender,
          school_id: school!.id,
          class_id: null,
        };
      });

      const { error } = await supabase.from('students').insert(studentsData);
      if (error) throw error;

      alert(t('admin.duplication.studentsSuccess', { count: selectedStudentsForDuplication.length }));
      setShowDuplicateStudentsModal(false);
      setSelectedStudentsForDuplication([]);
      setTargetYearForDuplication('');
      loadDashboardData();
    } catch (error: any) {
      console.error('Error duplicating students:', error);
      alert(t('admin.duplication.error') + ': ' + error.message);
    }
  };

  const handleDuplicateClasses = async () => {
    if (!targetYearForDuplication || selectedClassesForDuplication.length === 0) {
      alert(t('admin.duplication.selectClassesAndYear'));
      return;
    }

    try {
      for (const classId of selectedClassesForDuplication) {
        const classData = classes.find(c => c.id === classId);
        if (!classData) continue;

        const { data: newClass, error: classError } = await supabase
          .from('classes')
          .insert({
            name: classData.name,
            level: classData.level,
            capacity: classData.capacity,
            school_id: school!.id,
            school_year_id: targetYearForDuplication,
            academic_year: schoolYears.find(y => y.id === targetYearForDuplication)?.name || '',
            main_teacher_id: classData.main_teacher_id,
          })
          .select()
          .single();

        if (classError) throw classError;

        const { data: classSubjects } = await supabase
          .from('class_subjects')
          .select('subject_id, coefficient')
          .eq('class_id', classId);

        if (classSubjects && classSubjects.length > 0) {
          const subjectsData = classSubjects.map(cs => ({
            class_id: newClass.id,
            subject_id: cs.subject_id,
            coefficient: cs.coefficient,
          }));

          const { error: subjectsError } = await supabase
            .from('class_subjects')
            .insert(subjectsData);

          if (subjectsError) throw subjectsError;
        }
      }

      alert(t('admin.duplication.classesSuccess', { count: selectedClassesForDuplication.length }));
      setShowDuplicateClassesModal(false);
      setSelectedClassesForDuplication([]);
      setTargetYearForDuplication('');
      loadDashboardData();
    } catch (error: any) {
      console.error('Error duplicating classes:', error);
      alert(t('admin.duplication.error') + ': ' + error.message);
    }
  };

  const handleDuplicateTeachers = async () => {
    if (!targetYearForDuplication || selectedTeachersForDuplication.length === 0) {
      alert(t('admin.duplication.selectTeachersAndYear'));
      return;
    }

    try {
      const teachersData = selectedTeachersForDuplication.map(teacherId => {
        const teacher = teachers.find(t => t.id === teacherId);
        return {
          first_name: teacher?.first_name,
          last_name: teacher?.last_name,
          email: teacher?.email + '_' + targetYearForDuplication.substring(0, 8),
          phone: teacher?.phone,
          school_id: school!.id,
        };
      });

      const { error } = await supabase.from('teachers').insert(teachersData);
      if (error) throw error;

      alert(t('admin.duplication.teachersSuccess', { count: selectedTeachersForDuplication.length }));
      setShowDuplicateTeachersModal(false);
      setSelectedTeachersForDuplication([]);
      setTargetYearForDuplication('');
      loadDashboardData();
    } catch (error: any) {
      console.error('Error duplicating teachers:', error);
      alert(t('admin.duplication.error') + ': ' + error.message);
    }
  };

  if (loading) {
    return <div className="text-xl">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <h1 className="text-4xl font-bold mb-2">
          {t('admin.title')}
        </h1>
        <p className="text-xl opacity-90">{school?.name}</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-2">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCurrentView('dashboard')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              currentView === 'dashboard'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="w-4 h-4 inline mr-2" />
            {t('admin.nav.dashboard')}
          </button>
          <button
            onClick={() => setCurrentView('subjects')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              currentView === 'subjects'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
          <BookOpen className="w-4 h-4 inline mr-2" />
          {t('adminDashboard.nav.subjects')}
        </button>
        </div>
      </div>

      {currentView === 'dashboard' && (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600">{t('admin.stats.students')}</h3>
                <GraduationCap className="w-8 h-8 text-blue-600" />
              </div>
              <p className="text-3xl font-bold text-gray-900">{stats.students}</p>
              <p className="text-sm text-gray-500 mt-1">{t('admin.stats.studentsEnrolled', { count: stats.students })}</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600">{t('admin.stats.teachers')}</h3>
                <Users className="w-8 h-8 text-green-600" />
              </div>
              <p className="text-3xl font-bold text-gray-900">{stats.teachers}</p>
              <p className="text-sm text-gray-500 mt-1">{t('admin.stats.teachersCount', { count: stats.teachers })}</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600">{t('admin.stats.classes')}</h3>
                <School className="w-8 h-8 text-cyan-600" />
              </div>
              <p className="text-3xl font-bold text-gray-900">{stats.classes}</p>
              <p className="text-sm text-gray-500 mt-1">{t('admin.stats.classesActive', { count: stats.classes })}</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600">{t('admin.stats.absences')}</h3>
                <AlertCircle className="w-8 h-8 text-orange-600" />
              </div>
              <p className="text-3xl font-bold text-gray-900">{stats.pendingJustifications}</p>
              <p className="text-sm text-gray-500 mt-1">En attente</p>
            </div>
          </div>
        </div>
      )}

      {currentView === 'classes' && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">{t('adminDashboard.classes.title')}</h2>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setSelectedClassesForDuplication([]);
                  setTargetYearForDuplication('');
                  setShowDuplicateClassesModal(true);
                }}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Copy className="w-5 h-5" />
                <span>{t('admin.duplication.duplicate')}</span>
              </button>
              <button
                onClick={() => {
                  setEditingClass(null);
                  const selectedYearId = activeYear?.id || (schoolYears.length > 0 ? schoolYears[0].id : '');
                  const selectedYear = schoolYears.find(y => y.id === selectedYearId);
                  setClassForm({
                    name: '',
                    level: '',
                    capacity: 30,
                    main_teacher_id: '',
                    academic_year: selectedYear?.name || '2024-2025',
                    school_year_id: selectedYearId
                  });
                  setShowClassModal(true);
                }}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus className="w-5 h-5" />
                <span>{t('adminDashboard.classes.create')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {classes.map((cls) => (
              <div key={cls.id} className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{cls.name}</h3>
                    <p className="text-sm text-gray-600">{cls.level}</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => openEditClass(cls)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteClass(cls.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">{t('classes.capacity')}:</span>
                    <span className="font-medium">{cls.students?.[0]?.count || 0}/{cls.capacity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">{t('classes.academic_year')}:</span>
                    <span className="font-medium">{cls.academic_year}</span>
                  </div>
                  {cls.main_teacher && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">{t('classes.main_teacher')}:</span>
                      <span className="font-medium">
                        {cls.main_teacher.first_name} {cls.main_teacher.last_name}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => openSubjectsModal(cls.id)}
                  className="mt-4 w-full flex items-center justify-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>{t('classes.subjects_coefficients')}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {currentView === 'teachers' && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">{t('adminDashboard.teachers.title')}</h2>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setSelectedTeachersForDuplication([]);
                  setTargetYearForDuplication('');
                  setShowDuplicateTeachersModal(true);
                }}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Copy className="w-5 h-5" />
                <span>{t('admin.duplication.duplicate')}</span>
              </button>
              <button
                onClick={() => setShowTeacherModal(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus className="w-5 h-5" />
                <span>{t('adminDashboard.teachers.create')}</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.name')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.email')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.phone')}</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {teachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {teacher.first_name} {teacher.last_name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{teacher.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{teacher.phone || '-'}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDeleteTeacher(teacher.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {currentView === 'students' && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">{t('adminDashboard.students.title')}</h2>
            <div className="flex space-x-3">
              <button
                onClick={() => alert(t('adminDashboard.students.import_coming_soon'))}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Upload className="w-5 h-5" />
                <span>{t('adminDashboard.students.import_excel')}</span>
              </button>
              <button
                onClick={() => {
                  setEditingStudent(null);
                  setStudentForm({
                    first_name: '', last_name: '', date_of_birth: '', gender: 'M',
                    email: '', phone: '', address: '', class_id: '', parent_email: ''
                  });
                  setShowStudentModal(true);
                }}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus className="w-5 h-5" />
                <span>{t('adminDashboard.students.add')}</span>
              </button>
              <button
                onClick={() => {
                  setSelectedStudentsForDuplication([]);
                  setTargetYearForDuplication('');
                  setShowDuplicateStudentsModal(true);
                }}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Copy className="w-5 h-5" />
                <span>{t('admin.duplication.duplicate')}</span>
              </button>
            </div>
          </div>

          <div className="mb-4 flex gap-3">
            <input
              type="text"
              placeholder={t('adminDashboard.students.search_placeholder')}
              value={studentSearchQuery}
              onChange={(e) => setStudentSearchQuery(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={studentClassFilter}
              onChange={(e) => setStudentClassFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">{t('common.all_classes')}</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.name}>{cls.name}</option>
              ))}
            </select>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.name')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.email')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.class')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.date_of_birth')}</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {students
                  .filter(student => {
                    const matchesSearch = !studentSearchQuery ||
                      `${student.first_name} ${student.last_name}`.toLowerCase().includes(studentSearchQuery.toLowerCase()) ||
                      (student.email && student.email.toLowerCase().includes(studentSearchQuery.toLowerCase()));
                    const matchesClass = !studentClassFilter || student.class?.name === studentClassFilter;
                    return matchesSearch && matchesClass;
                  })
                  .map((student) => (
                  <tr key={student.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {student.first_name} {student.last_name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{student.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{student.class?.name || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {student.date_of_birth ? format(new Date(student.date_of_birth), 'dd/MM/yyyy') : '-'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end space-x-2">
                        <button
                          onClick={() => openEditStudent(student)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteStudent(student.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {currentView === 'parents' && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">{t('adminDashboard.parents.title')}</h2>
            <button
              onClick={() => setShowParentModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-5 h-5" />
              <span>{t('adminDashboard.parents.add')}</span>
            </button>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.name')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.email')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.phone')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('parents.relation')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('parents.children')}</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {parents.map((parent) => (
                  <tr key={parent.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {parent.first_name} {parent.last_name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{parent.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{parent.phone || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {parent.relation === 'father' ? t('parents.father') : parent.relation === 'mother' ? t('parents.mother') : t('parents.guardian')}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {t('parents.children_count', { count: parent.students?.length || 0 })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDeleteParent(parent.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {currentView === 'absences' && (
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">{t('adminDashboard.justifications.title')}</h2>

          <div className="space-y-4">
            {justifications.map((justification) => (
              <div key={justification.id} className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-2">
                      {justification.attendance.student.users.first_name} {justification.attendance.student.users.last_name}
                    </h3>
                    <div className="space-y-1 text-sm text-gray-600">
                      <p>
                        <span className="font-medium">{t('common.date')}:</span>{' '}
                        {format(new Date(justification.attendance.date), 'dd/MM/yyyy')}
                      </p>
                      <p>
                        <span className="font-medium">{t('justifications.reason')}:</span> {justification.reason}
                      </p>
                      {justification.document_url && (
                        <p>
                          <span className="font-medium">{t('justifications.document')}:</span>{' '}
                          <a
                            href={justification.document_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            {t('justifications.view_document')}
                          </a>
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => openJustificationModal(justification)}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{t('justifications.examine')}</span>
                  </button>
                </div>
              </div>
            ))}

            {justifications.length === 0 && (
              <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-600">
                {t('justifications.no_pending')}
              </div>
            )}
          </div>
        </div>
      )}

      {currentView === 'subjects' && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">{t('adminDashboard.subjects.title')}</h2>
            <button
              onClick={() => setShowSubjectModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-5 h-5" />
              <span>{t('subjects.create')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects.map((subject) => (
              <div key={subject.id} className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      {getLocalizedSubjectName(subject)}
                    </h3>
                    <p className="text-sm text-gray-600">{t('subjects.code')}: {subject.code}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteSubject(subject.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showClassModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {editingClass ? t('classes.modal.edit_title') : t('classes.modal.create_title')}
            </h3>
            <form onSubmit={editingClass ? handleUpdateClass : handleCreateClass} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('classes.modal.name')}</label>
                <input
                  type="text"
                  value={classForm.name}
                  onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('classes.modal.level')}</label>
                <input
                  type="text"
                  value={classForm.level}
                  onChange={(e) => setClassForm({ ...classForm, level: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('classes.modal.capacity')}</label>
                <input
                  type="number"
                  value={classForm.capacity}
                  onChange={(e) => setClassForm({ ...classForm, capacity: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('classes.modal.main_teacher')}</label>
                <select
                  value={classForm.main_teacher_id}
                  onChange={(e) => setClassForm({ ...classForm, main_teacher_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t('common.none')}</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.first_name} {teacher.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('classes.modal.academic_year')}</label>
                {schoolYears.length === 0 ? (
                  <div className="w-full px-4 py-3 border border-yellow-300 bg-yellow-50 rounded-lg text-sm text-yellow-800">
                    Aucune année scolaire disponible. Veuillez d'abord créer une année scolaire dans la section "Années Scolaires".
                  </div>
                ) : (
                  <select
                    value={classForm.school_year_id}
                    onChange={(e) => {
                      const selectedYear = schoolYears.find(y => y.id === e.target.value);
                      setClassForm({
                        ...classForm,
                        school_year_id: e.target.value,
                        academic_year: selectedYear?.name || ''
                      });
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">{t('classes.modal.selectYear')}</option>
                    {schoolYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.name} ({new Date(year.start_date).getFullYear()} - {new Date(year.end_date).getFullYear()})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingClass ? t('common.update') : t('common.create')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowClassModal(false);
                    setEditingClass(null);
                    setClassForm({ name: '', level: '', capacity: 30, main_teacher_id: '', academic_year: '2024-2025', school_year_id: activeYear?.id || '' });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showTeacherModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">{t('teachers.modal.create_title')}</h3>
            <form onSubmit={handleCreateTeacher} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.first_name')}</label>
                <input
                  type="text"
                  value={teacherForm.first_name}
                  onChange={(e) => setTeacherForm({ ...teacherForm, first_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.last_name')}</label>
                <input
                  type="text"
                  value={teacherForm.last_name}
                  onChange={(e) => setTeacherForm({ ...teacherForm, last_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.email')}</label>
                <input
                  type="email"
                  value={teacherForm.email}
                  onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.phone')}</label>
                <input
                  type="tel"
                  value={teacherForm.phone}
                  onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('teachers.modal.subjects')}</label>
                <div className="border border-gray-300 rounded-lg p-3 max-h-32 overflow-y-auto space-y-2">
                  {subjects.map((subject) => (
                    <label key={subject.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={teacherForm.subject_ids.includes(subject.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setTeacherForm({
                              ...teacherForm,
                              subject_ids: [...teacherForm.subject_ids, subject.id]
                            });
                          } else {
                            setTeacherForm({
                              ...teacherForm,
                              subject_ids: teacherForm.subject_ids.filter(id => id !== subject.id)
                            });
                          }
                        }}
                        className="rounded border-gray-300"
                      />
                      <span className="text-sm text-gray-700">{getLocalizedSubjectName(subject)}</span>
                    </label>
                  ))}
                  {subjects.length === 0 && (
                    <p className="text-sm text-gray-500">{t('teachers.modal.create_subjects_first')}</p>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('teachers.modal.classes')}</label>
                <div className="border border-gray-300 rounded-lg p-3 max-h-32 overflow-y-auto space-y-2">
                  {classes.map((cls) => (
                    <label key={cls.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={teacherForm.class_ids.includes(cls.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setTeacherForm({
                              ...teacherForm,
                              class_ids: [...teacherForm.class_ids, cls.id]
                            });
                          } else {
                            setTeacherForm({
                              ...teacherForm,
                              class_ids: teacherForm.class_ids.filter(id => id !== cls.id)
                            });
                          }
                        }}
                        className="rounded border-gray-300"
                      />
                      <span className="text-sm text-gray-700">{cls.name}</span>
                    </label>
                  ))}
                  {classes.length === 0 && (
                    <p className="text-sm text-gray-500">{t('teachers.modal.create_classes_first')}</p>
                  )}
                </div>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-xs text-blue-900">
                  {t('teachers.modal.credentials_info')}
                </p>
              </div>
              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {t('common.create')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTeacherModal(false);
                    setTeacherForm({ first_name: '', last_name: '', email: '', phone: '', subject_ids: [], class_ids: [] });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStudentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {editingStudent ? t('students.modal.edit_title') : t('students.modal.create_title')}
            </h3>
            <form onSubmit={editingStudent ? handleUpdateStudent : handleCreateStudent} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.first_name')}</label>
                <input
                  type="text"
                  value={studentForm.first_name}
                  onChange={(e) => setStudentForm({ ...studentForm, first_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.last_name')}</label>
                <input
                  type="text"
                  value={studentForm.last_name}
                  onChange={(e) => setStudentForm({ ...studentForm, last_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.date_of_birth')}</label>
                <input
                  type="date"
                  value={studentForm.date_of_birth}
                  onChange={(e) => setStudentForm({ ...studentForm, date_of_birth: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.gender')}</label>
                <select
                  value={studentForm.gender}
                  onChange={(e) => setStudentForm({ ...studentForm, gender: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="M">{t('common.male')}</option>
                  <option value="F">{t('common.female')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.email')}</label>
                <input
                  type="email"
                  value={studentForm.email}
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.phone')}</label>
                <input
                  type="tel"
                  value={studentForm.phone}
                  onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.address')}</label>
                <input
                  type="text"
                  value={studentForm.address}
                  onChange={(e) => setStudentForm({ ...studentForm, address: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.class')}</label>
                <select
                  value={studentForm.class_id}
                  onChange={(e) => setStudentForm({ ...studentForm, class_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t('common.none')}</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
              {!editingStudent && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('students.modal.parent_email')}</label>
                  <input
                    type="email"
                    value={studentForm.parent_email}
                    onChange={(e) => setStudentForm({ ...studentForm, parent_email: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="parent@example.com"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {t('students.modal.parent_email_info')}
                  </p>
                </div>
              )}
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-xs text-blue-900">
                  {t('students.modal.credentials_info')}
                </p>
              </div>
              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingStudent ? t('common.update') : t('common.register')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowStudentModal(false);
                    setEditingStudent(null);
                    setStudentForm({
                      first_name: '', last_name: '', date_of_birth: '', gender: 'M',
                      email: '', phone: '', address: '', class_id: '', parent_email: ''
                    });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showParentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">{t('parents.modal.add')}</h3>
            <form onSubmit={handleCreateParent} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.first_name')}</label>
                <input
                  type="text"
                  value={parentForm.first_name}
                  onChange={(e) => setParentForm({ ...parentForm, first_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.last_name')}</label>
                <input
                  type="text"
                  value={parentForm.last_name}
                  onChange={(e) => setParentForm({ ...parentForm, last_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.email')}</label>
                <input
                  type="email"
                  value={parentForm.email}
                  onChange={(e) => setParentForm({ ...parentForm, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.phone')}</label>
                <input
                  type="tel"
                  value={parentForm.phone}
                  onChange={(e) => setParentForm({ ...parentForm, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('parents.relation')}</label>
                <select
                  value={parentForm.relation}
                  onChange={(e) => setParentForm({ ...parentForm, relation: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="father">{t('parents.father')}</option>
                  <option value="mother">{t('parents.mother')}</option>
                  <option value="guardian">{t('parents.guardian')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('parents.children')}</label>
                <div className="border border-gray-300 rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                  {students.map((student) => (
                    <label key={student.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={parentForm.student_ids.includes(student.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setParentForm({
                              ...parentForm,
                              student_ids: [...parentForm.student_ids, student.id]
                            });
                          } else {
                            setParentForm({
                              ...parentForm,
                              student_ids: parentForm.student_ids.filter(id => id !== student.id)
                            });
                          }
                        }}
                        className="rounded border-gray-300"
                      />
                      <span className="text-sm text-gray-700">
                        {student.first_name} {student.last_name}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-xs text-blue-900">
                  {t('parents.modal.email_info')}
                </p>
              </div>
              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {t('common.add')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowParentModal(false);
                    setParentForm({
                      first_name: '', last_name: '', email: '', phone: '',
                      relation: 'father', student_ids: []
                    });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSubjectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-gray-900 mb-4">{t('subjects.modal.create')}</h3>
            <form onSubmit={handleCreateSubject} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('subjects.modal.name')} (Français)</label>
                <input
                  type="text"
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                  placeholder="Ex: Mathématiques"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('subjects.modal.name')} (العربية)</label>
                <input
                  type="text"
                  value={subjectForm.name_ar}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name_ar: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  dir="rtl"
                  placeholder="مثال: الرياضيات"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('subjects.modal.code')}</label>
                <input
                  type="text"
                  value={subjectForm.code}
                  onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                  placeholder="Ex: MATH"
                />
              </div>
              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {t('common.create')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSubjectModal(false);
                    setSubjectForm({ name: '', code: '' });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showJustificationModal && selectedJustification && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">{t('justifications.modal.examine_title')}</h3>

            <div className="space-y-4 mb-6">
              <div>
                <p className="text-sm text-gray-600">{t('justifications.modal.student')}</p>
                <p className="text-lg font-medium">
                  {selectedJustification.attendance.student.first_name} {selectedJustification.attendance.student.last_name}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">{t('justifications.modal.absence_date')}</p>
                <p className="text-lg font-medium">
                  {format(new Date(selectedJustification.attendance.date), 'dd/MM/yyyy')}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">{t('justifications.reason')}</p>
                <p className="text-lg">{selectedJustification.reason}</p>
              </div>
              {selectedJustification.document_url && (
                <div>
                  <p className="text-sm text-gray-600 mb-2">{t('justifications.modal.attached_document')}</p>
                  <a
                    href={selectedJustification.document_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    <FileText className="w-4 h-4" />
                    <span>{t('justifications.view_document')}</span>
                  </a>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('justifications.modal.decision')}</label>
                <div className="flex space-x-3">
                  <button
                    onClick={() => setJustificationReview({ ...justificationReview, status: 'approved' })}
                    className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-lg border-2 ${
                      justificationReview.status === 'approved'
                        ? 'border-green-600 bg-green-50 text-green-700'
                        : 'border-gray-300 bg-white text-gray-700'
                    }`}
                  >
                    <Check className="w-5 h-5" />
                    <span>{t('justifications.modal.approve')}</span>
                  </button>
                  <button
                    onClick={() => setJustificationReview({ ...justificationReview, status: 'rejected' })}
                    className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-lg border-2 ${
                      justificationReview.status === 'rejected'
                        ? 'border-red-600 bg-red-50 text-red-700'
                        : 'border-gray-300 bg-white text-gray-700'
                    }`}
                  >
                    <X className="w-5 h-5" />
                    <span>{t('justifications.modal.reject')}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('justifications.modal.comment')}</label>
                <textarea
                  value={justificationReview.admin_comment}
                  onChange={(e) => setJustificationReview({ ...justificationReview, admin_comment: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder={t('justifications.modal.comment_placeholder')}
                />
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={handleReviewJustification}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {t('justifications.modal.validate')}
                </button>
                <button
                  onClick={() => {
                    setShowJustificationModal(false);
                    setSelectedJustification(null);
                    setJustificationReview({ status: 'approved', admin_comment: '' });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSubjectsAssignModal && selectedClassForSubjects && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {t('classes.subjects_coefficients')}
            </h3>

            <div className="space-y-4 mb-6">
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3">{t('classes.modal.add_subject')}</h4>
                <div className="flex space-x-3">
                  <select
                    value={newClassSubject.subject_id}
                    onChange={(e) => setNewClassSubject({ ...newClassSubject, subject_id: e.target.value })}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">{t('classes.modal.select_subject')}</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {getLocalizedSubjectName(subject)} ({subject.code})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={newClassSubject.coefficient}
                    onChange={(e) => setNewClassSubject({ ...newClassSubject, coefficient: parseFloat(e.target.value) })}
                    placeholder={t('classes.modal.coefficient')}
                    className="w-24 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="0.5"
                    step="0.5"
                  />
                  <button
                    onClick={handleAddClassSubject}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-3">{t('classes.modal.assigned_subjects')}</h4>
                <div className="space-y-2">
                  {classSubjects.map((cs) => (
                    <div key={cs.id} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">{getLocalizedSubjectName(cs.subject)}</p>
                        <p className="text-sm text-gray-600">{t('subjects.code')}: {cs.subject.code}</p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                          {t('classes.modal.coef')} {cs.coefficient}
                        </span>
                        <button
                          onClick={() => handleDeleteClassSubject(cs.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {classSubjects.length === 0 && (
                    <p className="text-gray-600 text-center py-4">{t('classes.modal.no_assigned_subjects')}</p>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setShowSubjectsAssignModal(false);
                setSelectedClassForSubjects(null);
                setNewClassSubject({ subject_id: '', coefficient: 1 });
              }}
              className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      )}

      {showDuplicateStudentsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">{t('admin.duplication.duplicateStudents')}</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('admin.duplication.selectTargetYear')}
              </label>
              <select
                value={targetYearForDuplication}
                onChange={(e) => setTargetYearForDuplication(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('admin.duplication.selectYear')}</option>
                {schoolYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name} ({new Date(year.start_date).getFullYear()} - {new Date(year.end_date).getFullYear()})
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('admin.duplication.selectStudents')}
              </label>
              <div className="max-h-64 overflow-y-auto border border-gray-300 rounded-lg p-3 space-y-2">
                {students.map((student) => (
                  <label key={student.id} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedStudentsForDuplication.includes(student.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedStudentsForDuplication([...selectedStudentsForDuplication, student.id]);
                        } else {
                          setSelectedStudentsForDuplication(selectedStudentsForDuplication.filter(id => id !== student.id));
                        }
                      }}
                      className="w-4 h-4"
                    />
                    <span>{student.first_name} {student.last_name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={handleDuplicateStudents}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                {t('admin.duplication.duplicate')}
              </button>
              <button
                onClick={() => {
                  setShowDuplicateStudentsModal(false);
                  setSelectedStudentsForDuplication([]);
                  setTargetYearForDuplication('');
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDuplicateClassesModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">{t('admin.duplication.duplicateClasses')}</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('admin.duplication.selectTargetYear')}
              </label>
              <select
                value={targetYearForDuplication}
                onChange={(e) => setTargetYearForDuplication(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('admin.duplication.selectYear')}</option>
                {schoolYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name} ({new Date(year.start_date).getFullYear()} - {new Date(year.end_date).getFullYear()})
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('admin.duplication.selectClasses')}
              </label>
              <div className="max-h-64 overflow-y-auto border border-gray-300 rounded-lg p-3 space-y-2">
                {classes.map((cls) => (
                  <label key={cls.id} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedClassesForDuplication.includes(cls.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedClassesForDuplication([...selectedClassesForDuplication, cls.id]);
                        } else {
                          setSelectedClassesForDuplication(selectedClassesForDuplication.filter(id => id !== cls.id));
                        }
                      }}
                      className="w-4 h-4"
                    />
                    <span>{cls.name} - {cls.level}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={handleDuplicateClasses}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                {t('admin.duplication.duplicate')}
              </button>
              <button
                onClick={() => {
                  setShowDuplicateClassesModal(false);
                  setSelectedClassesForDuplication([]);
                  setTargetYearForDuplication('');
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDuplicateTeachersModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">{t('admin.duplication.duplicateTeachers')}</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('admin.duplication.selectTargetYear')}
              </label>
              <select
                value={targetYearForDuplication}
                onChange={(e) => setTargetYearForDuplication(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('admin.duplication.selectYear')}</option>
                {schoolYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name} ({new Date(year.start_date).getFullYear()} - {new Date(year.end_date).getFullYear()})
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('admin.duplication.selectTeachers')}
              </label>
              <div className="max-h-64 overflow-y-auto border border-gray-300 rounded-lg p-3 space-y-2">
                {teachers.map((teacher) => (
                  <label key={teacher.id} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedTeachersForDuplication.includes(teacher.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedTeachersForDuplication([...selectedTeachersForDuplication, teacher.id]);
                        } else {
                          setSelectedTeachersForDuplication(selectedTeachersForDuplication.filter(id => id !== teacher.id));
                        }
                      }}
                      className="w-4 h-4"
                    />
                    <span>{teacher.first_name} {teacher.last_name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={handleDuplicateTeachers}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                {t('admin.duplication.duplicate')}
              </button>
              <button
                onClick={() => {
                  setShowDuplicateTeachersModal(false);
                  setSelectedTeachersForDuplication([]);
                  setTargetYearForDuplication('');
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
