import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GraduationCap, Download, MessageCircle, X, Send, Plus, CreditCard as Edit2, Eye, FileText, AlertCircle, BookOpen, User, Mail, Phone, MapPin, Calendar as CalendarIcon, Save, Copy, Upload, CheckCircle, Trash2, Key } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { generateBulletinPDF } from '../lib/bulletinPdfGenerator';
import { generateWelcomeSheetPDF } from '../lib/welcomeSheetGenerator';
import BulkStudentImport from '../components/BulkStudentImport';
import i18n from '../lib/i18n';
import { hasAdminAccess } from '../lib/impersonation';

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  address?: string;
  date_of_birth?: string;
  gender: string;
  class_id?: string;
  username?: string;
  temporary_password?: string;
  class?: {
    id: string;
    name: string;
    level: string;
  };
  parents?: Array<{
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    phone?: string;
  }>;
}

interface Grade {
  id: string;
  grade_value: number;
  exam: {
    exam_name: string;
    coefficient: number;
    date: string;
    trimester: number;
    subject: {
      name: string;
    };
  };
}

interface Absence {
  id: string;
  date: string;
  status: string;
  justification_status: string;
  period: string;
}

interface SubjectDetail {
  subject_id?: string;
  subject_name: string;
  exams: {
    exam_name: string;
    grade_value: number;
    coefficient: number;
    date: string;
    class_average?: number;
    min_grade?: number;
    max_grade?: number;
  }[];
  average: number;
  appreciation?: string;
  coefficient?: number;
}


interface Bulletin {
  id: string;
  period: string;
  trimester: number;
  general_average: number;
  class_rank: number;
  total_students: number;
  teacher_appreciation: string;
  class_average?: number;
  min_average?: number;
  max_average?: number;
  subjects?: SubjectDetail[];
  student?: {
    first_name: string;
    last_name: string;
  };
  class?: {
    id: string;
    name: string;
    level: string;
  };
}

interface Class {
  id: string;
  name: string;
  level: string;
}

type View = 'list' | 'create' | 'edit' | 'details';
type DetailsTab = 'info' | 'grades' | 'absences' | 'bulletins' | 'messages';

export default function Students() {
  const { t } = useTranslation();
  const resetPassword = async (userId: string) => {
  const tempPassword = Math.random().toString(36).slice(-8);

  const { error } = await supabase.rpc('reset_user_password', {
    p_user_id: userId,
    p_new_password: tempPassword
  });

  if (error) {
    alert('Erreur lors de la réinitialisation');
    return;
  }

  alert(`Nouveau mot de passe temporaire : ${tempPassword}`);
};

  const { school, user } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>('list');
  const [detailsTab, setDetailsTab] = useState<DetailsTab>('info');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    address: '',
    date_of_birth: '',
    gender: 'M',
    class_id: '',
    parent_email: '',
    parent_first_name: '',
    parent_last_name: '',
    parent_phone: ''
  });
  const [generatedCredentials, setGeneratedCredentials] = useState<{
    username: string;
    password: string;
    studentName: string;
    parentEmail: string;
    parentPassword?: string;
    parentName: string;
    isNewParent: boolean;
  } | null>(null);
  const [showCredentialsModal, setShowCredentialsModal] = useState(false);
  const [messageSubject, setMessageSubject] = useState('');
  const [messageContent, setMessageContent] = useState('');
  const [messageRecipient, setMessageRecipient] = useState<'student' | 'parents'>('parents');
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [studentGrades, setStudentGrades] = useState<Grade[]>([]);
  const [studentAbsences, setStudentAbsences] = useState<Absence[]>([]);
  const [studentBulletins, setStudentBulletins] = useState<Bulletin[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [schoolYears, setSchoolYears] = useState<Array<{ id: string; name: string; start_date: string; end_date: string }>>([]);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [selectedStudentsForDuplication, setSelectedStudentsForDuplication] = useState<string[]>([]);
  const [targetYearForDuplication, setTargetYearForDuplication] = useState('');
  const [targetClasses, setTargetClasses] = useState<Array<{ id: string; name: string; level: string }>>([]);
  const [classMapping, setClassMapping] = useState<Record<string, string>>({});
  const [duplicationStep, setDuplicationStep] = useState<'select' | 'map'>('select');
  const [searchQuery, setSearchQuery] = useState('');
  const [duplicationClassFilter, setDuplicationClassFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTrimester, setSelectedTrimester] = useState<string>('1');
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [accountStatusFilter, setAccountStatusFilter] = useState<'all' | 'activated' | 'pending'>('all');
  const [selectedStudentsForDeletion, setSelectedStudentsForDeletion] = useState<string[]>([]);
  const [selectedStudentsForEmail, setSelectedStudentsForEmail] = useState<string[]>([]);
  const [sendingEmails, setSendingEmails] = useState(false);
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');

  const formatClassName = (className: string, level: string) => {
    return `${level}_${className}`;
  };

  const availableLevels = [...new Set(classes.map(c => c.level))].sort();

  const filteredClassesForFilter = levelFilter === 'all'
    ? classes
    : classes.filter(c => c.level === levelFilter);

  useEffect(() => {
    if (yearLoading) return;

    loadStudents();
    loadClasses();
  }, [activeYear, yearLoading]);

  useEffect(() => {
    if (user) {
      loadSchoolYears();
    }
  }, [user]);

  useEffect(() => {
    if (selectedStudent && view === 'details') {
      if (detailsTab === 'grades') loadStudentGrades(selectedStudent.id);
      if (detailsTab === 'absences') loadStudentAbsences(selectedStudent.id);
      if (detailsTab === 'bulletins') loadStudentBulletins(selectedStudent.id);
    }
  }, [selectedStudent, detailsTab, view]);

  const loadClasses = async () => {
    if (!activeYear) {
      setClasses([]);
      return;
    }

    try {
      const { data } = await supabase
        .from('classes')
        .select('id, name, level')
        .eq('school_id', school!.id)
        .eq('school_year_id', activeYear.id)
        .order('name');
      setClasses(data || []);
    } catch (error) {
      console.error('Error loading classes:', error);
    }
  };

  const loadStudents = async () => {
    try {
      setLoading(true);

      if (!activeYear) {
        setStudents([]);
        setLoading(false);
        return;
      }

      // First, get enrollments for the active school year to find student IDs
      const { data: enrollments, error: enrollmentsError } = await supabase
        .from('class_enrollments')
        .select(`
          student_id,
          class_id,
          classes(id, name, level)
        `)
        .eq('school_year_id', activeYear.id);

      if (enrollmentsError) {
        console.error('Error loading enrollments:', enrollmentsError);
        setStudents([]);
        setLoading(false);
        return;
      }

      if (!enrollments || enrollments.length === 0) {
        setStudents([]);
        setLoading(false);
        return;
      }

      const studentIds = enrollments.map(e => e.student_id);

      // Load students only for those enrolled in the active school year
      const { data: studentsData, error } = await supabase
        .from('students')
        .select(`
          id,
          date_of_birth,
          gender,
          users!students_id_fkey(first_name, last_name, email, phone, address, username, temporary_password, school_id)
        `)
        .in('id', studentIds)
        .eq('users.school_id', school!.id)
        .order('users(first_name)');

      if (error) {
        console.error('Error loading students:', error);
        setStudents([]);
        setLoading(false);
        return;
      }

      if (!studentsData || studentsData.length === 0) {
        setStudents([]);
        setLoading(false);
        return;
      }

      const enrollmentMap = new Map(
        enrollments?.map(e => [e.student_id, { class_id: e.class_id, class: e.classes }]) || []
      );

      const { data: parentsData } = await supabase
        .from('parent_students')
        .select(`
          student_id,
          relationship,
          parent:users!parent_students_parent_id_fkey(id, first_name, last_name, email, phone)
        `)
        .in('student_id', studentIds);

      const parentsMap = new Map<string, Array<any>>();
      parentsData?.forEach(ps => {
        if (!parentsMap.has(ps.student_id)) {
          parentsMap.set(ps.student_id, []);
        }
        if (ps.parent) {
          parentsMap.get(ps.student_id)?.push({
            id: ps.parent.id,
            first_name: ps.parent.first_name,
            last_name: ps.parent.last_name,
            email: ps.parent.email,
            phone: ps.parent.phone
          });
        }
      });

      const formattedStudents = studentsData.map(s => {
        const enrollment = enrollmentMap.get(s.id);
        return {
          id: s.id,
          first_name: s.users?.first_name || '',
          last_name: s.users?.last_name || '',
          email: s.users?.email || '',
          phone: s.users?.phone,
          address: s.users?.address,
          date_of_birth: s.date_of_birth,
          gender: s.gender || 'M',
          class_id: enrollment?.class_id,
          username: s.users?.username,
          temporary_password: s.users?.temporary_password,
          class: enrollment?.class,
          parents: parentsMap.get(s.id) || []
        };
      });

      setStudents(formattedStudents);
    } catch (error) {
      console.error('Error loading students:', error);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (!confirm(t('students.delete_confirm') || 'Êtes-vous sûr de vouloir supprimer cet élève ? Cette action supprimera toutes les données associées (notes, absences, bulletins, etc.).')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', studentId);

      if (error) {
        console.error('Error deleting student:', error);
        alert(t('students.delete_error') || 'Erreur lors de la suppression de l\'élève');
        return;
      }

      alert(t('students.delete_success') || 'Élève supprimé avec succès');
      loadStudents();
      setView('list');
    } catch (error) {
      console.error('Error deleting student:', error);
      alert(t('students.delete_error') || 'Erreur lors de la suppression de l\'élève');
    }
  };

  const handleBulkDeleteStudents = async () => {
    if (selectedStudentsForDeletion.length === 0) {
      return;
    }

    const confirmMessage = selectedStudentsForDeletion.length === 1
      ? t('students.delete_confirm') || 'Êtes-vous sûr de vouloir supprimer cet élève ?'
      : `Êtes-vous sûr de vouloir supprimer ${selectedStudentsForDeletion.length} élèves ? Cette action supprimera toutes leurs données associées.`;

    if (!confirm(confirmMessage)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('users')
        .delete()
        .in('id', selectedStudentsForDeletion);

      if (error) {
        console.error('Error deleting students:', error);
        alert(t('students.delete_error') || 'Erreur lors de la suppression des élèves');
        return;
      }

      alert(`${selectedStudentsForDeletion.length} élève(s) supprimé(s) avec succès`);
      setSelectedStudentsForDeletion([]);
      loadStudents();
    } catch (error) {
      console.error('Error deleting students:', error);
      alert(t('students.delete_error') || 'Erreur lors de la suppression des élèves');
    }
  };

  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudentsForDeletion(prev =>
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const toggleStudentSelectionForEmail = (studentId: string) => {
    setSelectedStudentsForEmail(prev =>
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const toggleAllStudents = () => {
    const filteredStudentIds = students.filter(student => {
      const matchesSearch = searchTerm === '' ||
        student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (student.class?.name || '').toLowerCase().includes(searchTerm.toLowerCase());
      const isActivated = !student.temporary_password;
      const matchesStatus = accountStatusFilter === 'all' ||
        (accountStatusFilter === 'activated' && isActivated) ||
        (accountStatusFilter === 'pending' && !isActivated);
      const matchesLevel = levelFilter === 'all' ||
        (student.class && student.class.level === levelFilter);
      const matchesClass = classFilter === 'all' ||
        (student.class && student.class.id === classFilter);
      return matchesSearch && matchesStatus && matchesLevel && matchesClass;
    }).map(s => s.id);

    if (selectedStudentsForDeletion.length === filteredStudentIds.length) {
      setSelectedStudentsForDeletion([]);
    } else {
      setSelectedStudentsForDeletion(filteredStudentIds);
    }
  };

  const toggleAllStudentsForEmail = () => {
    const filteredStudentIds = students.filter(student => {
      const matchesSearch = searchTerm === '' ||
        student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (student.class?.name || '').toLowerCase().includes(searchTerm.toLowerCase());
      const isActivated = !student.temporary_password;
      const matchesStatus = accountStatusFilter === 'all' ||
        (accountStatusFilter === 'activated' && isActivated) ||
        (accountStatusFilter === 'pending' && !isActivated);
      const matchesLevel = levelFilter === 'all' ||
        (student.class && student.class.level === levelFilter);
      const matchesClass = classFilter === 'all' ||
        (student.class && student.class.id === classFilter);
      return matchesSearch && matchesStatus && matchesLevel && matchesClass;
    }).map(s => s.id);

    if (selectedStudentsForEmail.length === filteredStudentIds.length) {
      setSelectedStudentsForEmail([]);
    } else {
      setSelectedStudentsForEmail(filteredStudentIds);
    }
  };

  const handleBulkSendCredentials = async () => {
    if (selectedStudentsForEmail.length === 0) {
      alert('Veuillez sélectionner au moins un élève');
      return;
    }

    if (!confirm(`Envoyer les identifiants par email pour ${selectedStudentsForEmail.length} élève(s) ?`)) {
      return;
    }

    try {
      setSendingEmails(true);
      let successCount = 0;
      let errorCount = 0;

      for (const studentId of selectedStudentsForEmail) {
        const student = students.find(s => s.id === studentId);
        if (!student) continue;

        if (!student.parents || student.parents.length === 0) {
          console.log(`No parent found for student ${student.first_name} ${student.last_name}`);
          errorCount++;
          continue;
        }

        const parent = student.parents[0];
        if (!parent.email) {
          console.log(`No email for parent of ${student.first_name} ${student.last_name}`);
          errorCount++;
          continue;
        }

        try {
          await supabase.functions.invoke('send-welcome-email', {
            body: {
              parentEmail: parent.email,
              parentName: `${parent.first_name} ${parent.last_name}`,
              studentName: student.first_name,
              studentUsername: student.username || '',
              studentPassword: student.temporary_password || '',
              schoolName: school?.name || "EduNote"
            }
          });
          successCount++;
        } catch (error) {
          console.error(`Error sending email for ${student.first_name} ${student.last_name}:`, error);
          errorCount++;
        }
      }

      alert(`Emails envoyés: ${successCount}\nErreurs: ${errorCount}`);
      setSelectedStudentsForEmail([]);
    } catch (error: any) {
      console.error('Error sending bulk emails:', error);
      alert('Erreur lors de l\'envoi des emails: ' + error.message);
    } finally {
      setSendingEmails(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      const headers = [
        'Prénom',
        'Nom',
        'Genre (M/F)',
        'Date de naissance (AAAA-MM-JJ)',
        'Téléphone élève',
        'Adresse',
        'Classe',
        'Email parent *',
        'Prénom parent',
        'Nom parent',
        'Téléphone parent'
      ];

      const rows = students.map(student => {
        const parent = student.parents && student.parents.length > 0 ? student.parents[0] : null;
        const className = student.class ? formatClassName(student.class.name, student.class.level) : '';

        return [
          student.first_name,
          student.last_name,
          student.gender,
          student.date_of_birth || '',
          student.phone || '',
          student.address || '',
          className,
          parent?.email || '',
          parent?.first_name || '',
          parent?.last_name || '',
          parent?.phone || ''
        ];
      });

      const csvContent = [
        headers.join(','),
        ...rows.map(row =>
          row.map(cell => {
            const cellStr = String(cell);
            if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
              return `"${cellStr.replace(/"/g, '""')}"`;
            }
            return cellStr;
          }).join(',')
        )
      ].join('\n');

      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `eleves_${activeYear?.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Erreur lors de l\'export CSV');
    }
  };

  const loadStudentGrades = async (studentId: string) => {
    try {
      setLoadingDetails(true);
      const { data, error } = await supabase
        .from('grades')
        .select(`
          id,
          grade_value,
          exam_name,
          coefficient,
          date,
          trimester,
          subject:subjects(name)
        `)
        .eq('student_id', studentId)
        .order('id', { ascending: false });

      if (error) {
        console.error('Error loading grades:', error);
        setStudentGrades([]);
        return;
      }

      const formattedGrades = data?.map((g: any) => ({
        id: g.id,
        grade_value: g.grade_value,
        exam: {
          exam_name: g.exam_name,
          coefficient: g.coefficient,
          date: g.date,
          trimester: g.trimester,
          subject: {
            name: g.subject?.name
          }
        }
      })) || [];

      setStudentGrades(formattedGrades);
    } catch (error) {
      console.error('Error loading grades:', error);
      setStudentGrades([]);
    } finally {
      setLoadingDetails(false);
    }
  };

  const loadStudentAbsences = async (studentId: string) => {
    try {
      setLoadingDetails(true);
      const { data } = await supabase
        .from('attendances')
        .select('id, date, status, justification_status, period')
        .eq('student_id', studentId)
        .in('status', ['absent', 'late'])
        .order('date', { ascending: false });

      setStudentAbsences(data || []);
    } catch (error) {
      console.error('Error loading absences:', error);
    } finally {
      setLoadingDetails(false);
    }
  };

  const loadStudentBulletins = async (studentId: string) => {
    try {
      setLoadingDetails(true);
      console.log('=== LOADING BULLETINS ===');
      console.log('Student ID:', studentId);
      console.log('Active Year ID:', activeYear?.id);

      const { data: reportCards, error: reportError } = await supabase.rpc('get_student_report_cards', {
        p_student_id: studentId,
        p_school_year_id: activeYear!.id
      });

      console.log('Report cards loaded:', reportCards);
      console.log('Report cards error:', reportError);

      if (reportError) {
        console.error('Error loading report cards:', reportError);
        setStudentBulletins([]);
        return;
      }

      if (!reportCards || reportCards.length === 0) {
        console.log('No report cards found');
        setStudentBulletins([]);
        return;
      }

      const bulletinsData: Bulletin[] = await Promise.all(
        reportCards.map(async (card: any) => {
          const trimester = parseInt(card.period.replace('T', ''));

          const { data: grades } = await supabase.rpc('get_student_grades', {
            p_student_id: studentId,
            p_trimester: trimester,
            p_school_year_id: activeYear!.id
          });

          const subjectMap: any = {};

          console.log('Grades for trimester:', grades);
          console.log('Current language:', i18n.language);

          for (const grade of grades || []) {
            const subjectKey = grade.subject_id;
            const subjectName = i18n.language === 'ar' ? (grade.subject_name_ar || grade.subject_name) : grade.subject_name;

            console.log('Subject:', {
              id: grade.subject_id,
              name_fr: grade.subject_name,
              name_ar: grade.subject_name_ar,
              selected: subjectName
            });

            if (!subjectMap[subjectKey]) {
              subjectMap[subjectKey] = {
                subject_name: subjectName,
                subject_id: grade.subject_id,
                exams: [],
                average: 0,
              };
            }

            const { data: allGrades } = await supabase.rpc('get_class_grades_for_exam', {
              p_exam_name: grade.exam_name,
              p_subject_id: grade.subject_id,
              p_class_id: card.class_id,
              p_trimester: trimester,
              p_date: grade.date
            });

            let classAverage, minGrade, maxGrade;
            if (allGrades && allGrades.length > 0) {
              const gradeValues = allGrades.map(g => g.grade_value);
              classAverage = gradeValues.reduce((sum, val) => sum + val, 0) / gradeValues.length;
              minGrade = Math.min(...gradeValues);
              maxGrade = Math.max(...gradeValues);
            }

            subjectMap[subjectKey].exams.push({
              exam_name: grade.exam_name,
              grade_value: grade.grade_value,
              coefficient: grade.coefficient,
              date: grade.date,
              class_average: classAverage,
              min_grade: minGrade,
              max_grade: maxGrade,
            });
          }

          // Récupérer les coefficients des matières depuis class_subjects
          const { data: classSubjects } = await supabase
            .from('class_subjects')
            .select('subject_id, coefficient')
            .eq('class_id', card.class_id);
          
          const subjectCoefficients = new Map(
            classSubjects?.map(cs => [cs.subject_id, cs.coefficient]) || []
          );
          
          Object.values(subjectMap).forEach((subject: any) => {
            const totalCoeff = subject.exams.reduce((sum: number, e: any) => sum + e.coefficient, 0);
            const weighted = subject.exams.reduce(
              (sum: number, e: any) => sum + (e.grade_value * e.coefficient),
              0
            );
            subject.average = totalCoeff > 0 ? weighted / totalCoeff : 0;
            subject.coefficient = subjectCoefficients.get(subject.subject_id) || 1;
          });


          const { data: subjectApps } = await supabase.rpc('get_subject_appreciations', {
            p_report_card_id: card.id
          });

          if (subjectApps) {
            subjectApps.forEach((app: any) => {
              const subjectKey = app.subject_id;
              if (subjectMap[subjectKey]) {
                subjectMap[subjectKey].appreciation = app.appreciation;
              }
            });
          }

          return {
            id: card.id,
            period: card.period,
            trimester,
            general_average: card.general_average,
            class_rank: card.rank,
            total_students: card.total_students,
            teacher_appreciation: card.teacher_appreciation,
            class_average: card.class_average,
            min_average: card.min_average,
            max_average: card.max_average,
            subjects: Object.values(subjectMap),
            student: {
              first_name: card.student_first_name,
              last_name: card.student_last_name
            },
            class: {
              id: card.class_id,
              name: card.class_name,
              level: card.class_level
            },
          };
        })
      );

      setStudentBulletins(bulletinsData);

      if (bulletinsData.length > 0) {
        setSelectedTrimester(bulletinsData[0].period.replace('T', ''));
      }
    } catch (error) {
      console.error('Error loading bulletins:', error);
      setStudentBulletins([]);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleDownloadBulletin = async (bulletinId: string) => {
    try {
      const bulletin = studentBulletins.find(b => b.id === bulletinId);
      if (!bulletin) {
        alert('Erreur: Bulletin non trouvé');
        return;
      }

      const { data: settings } = await supabase
        .from('school_settings')
        .select('*')
        .eq('school_id', school!.id)
        .maybeSingle();

      const formattedSubjects = (bulletin.subjects || []).map(subject => {
        const exams = subject.exams || [];
        const classAvgValues = exams.map(e => e.class_average).filter(v => v != null) as number[];
        const subjectClassAvg = classAvgValues.length > 0
          ? classAvgValues.reduce((s, v) => s + v, 0) / classAvgValues.length
          : undefined;
        const subjectMax = exams.map(e => e.max_grade).filter(v => v != null).length > 0
          ? Math.max(...exams.map(e => e.max_grade).filter(v => v != null) as number[])
          : undefined;
        const subjectMin = exams.map(e => e.min_grade).filter(v => v != null).length > 0
          ? Math.min(...exams.map(e => e.min_grade).filter(v => v != null) as number[])
          : undefined;

        return {
          ...subject,
          class_average: subjectClassAvg,
          min_grade: subjectMin,
          max_grade: subjectMax,
        };
      });

      const bulletinData = {
        id: bulletin.id,
        period: `Trimestre ${bulletin.period.replace('T', '')}`,
        general_average: bulletin.general_average ?? 0,
        rank: bulletin.class_rank,
        total_students: bulletin.total_students,
        teacher_appreciation: bulletin.teacher_appreciation,
        class_average: bulletin.class_average,
        min_average: bulletin.min_average,
        max_average: bulletin.max_average,
        student: bulletin.student,
        class: bulletin.class,
        subjects: formattedSubjects,
        academic_year: activeYear!.name,
      };

      await generateBulletinPDF(bulletinData, school!, settings);
    } catch (error: any) {
      console.error('Error generating PDF:', error);
      alert(`Erreur: ${error.message}`);
    }
  };

  const handleCreate = () => {
    setFormData({
      first_name: '',
      last_name: '',
      phone: '',
      address: '',
      date_of_birth: '',
      gender: 'M',
      class_id: '',
      parent_email: '',
      parent_first_name: '',
      parent_last_name: '',
      parent_phone: ''
    });
    setView('create');
  };

  const handleEdit = (student: Student) => {
    setSelectedStudent(student);
    const firstParent = student.parents && student.parents.length > 0 ? student.parents[0] : null;
    setFormData({
      first_name: student.first_name,
      last_name: student.last_name,
      phone: student.phone || '',
      address: student.address || '',
      date_of_birth: student.date_of_birth || '',
      gender: student.gender,
      class_id: student.class_id || '',
      parent_email: firstParent?.email || '',
      parent_first_name: firstParent?.first_name || '',
      parent_last_name: firstParent?.last_name || '',
      parent_phone: firstParent?.phone || ''
    });
    setView('edit');
  };

  const handleViewDetails = (student: Student) => {
    setSelectedStudent(student);
    setDetailsTab('info');
    setView('details');
  };

  const handleSaveStudent = async () => {
  try {
    setSaving(true);

    if (view === 'edit' && selectedStudent) {
      await supabase
        .from('users')
        .update({
          first_name: formData.first_name,
          last_name: formData.last_name,
          phone: formData.phone || null,
          address: formData.address || null,
        })
        .eq('id', selectedStudent.id);

      await supabase
        .from('students')
        .update({
          date_of_birth: formData.date_of_birth || null,
          gender: formData.gender,
        })
        .eq('id', selectedStudent.id);

      if (formData.class_id && activeYear) {
        const { data: existingEnrollment } = await supabase
          .from('class_enrollments')
          .select('id')
          .eq('student_id', selectedStudent.id)
          .eq('school_year_id', activeYear.id)
          .maybeSingle();

        if (existingEnrollment) {
          await supabase
            .from('class_enrollments')
            .update({ class_id: formData.class_id })
            .eq('id', existingEnrollment.id);
        } else {
          await supabase.from('class_enrollments').insert({
            student_id: selectedStudent.id,
            class_id: formData.class_id,
            school_year_id: activeYear.id
          });
        }
      }

      if (formData.parent_email) {
        const { data: parentUser } = await supabase
          .from('users')
          .select('id')
          .eq('email', formData.parent_email)
          .eq('role', 'parent')
          .maybeSingle();

        if (parentUser) {
          const { data: existingLink } = await supabase
            .from('parent_students')
            .select('id')
            .eq('parent_id', parentUser.id)
            .eq('student_id', selectedStudent.id)
            .maybeSingle();

          if (!existingLink) {
            await supabase.from('parent_students').insert({
              parent_id: parentUser.id,
              student_id: selectedStudent.id,
              relationship: 'parent'
            });
          }
        }
      }

      await loadStudents();
      setView('list');
      return;
    }

    const { data, error } = await supabase.rpc('create_user_with_credentials', {
      p_first_name: formData.first_name,
      p_last_name: formData.last_name,
      p_email: formData.parent_email || null,
      p_school_id: school!.id,
      p_role: 'student',
      p_gender: formData.gender,
      p_date_of_birth: formData.date_of_birth || null,
      p_phone: formData.phone || null,
      p_address: formData.address || null,
      p_parent_first_name: formData.parent_first_name || null,
      p_parent_last_name: formData.parent_last_name || null
    });

    if (error) throw error;

    setGeneratedCredentials({
      username: data.username,
      password: data.temporary_password,
      studentName: `${formData.first_name} ${formData.last_name}`,
      parentEmail: formData.parent_email,
      parentPassword: data.parent_is_new ? data.parent_temporary_password : undefined,
      parentName: `${formData.parent_first_name} ${formData.parent_last_name}`,
      isNewParent: !!data.parent_is_new
    });

    setShowCredentialsModal(true);

    supabase.functions.invoke('send-welcome-email', {
      body: {
        parentEmail: formData.parent_email,
        parentName: `${formData.parent_first_name} ${formData.parent_last_name}`,
        parentUsername: data.parent_is_new ? data.parent_username : undefined,
        parentPassword: data.parent_is_new ? data.parent_temporary_password : undefined,
        studentName: formData.first_name,
        studentUsername: data.username,
        studentPassword: data.temporary_password,
        schoolName: school?.name || "EduNote"
      }
    }).catch(e => console.log("Email non envoyé", e));

    if (formData.class_id) {
      await supabase.from('class_enrollments').insert({
        student_id: data.id,
        class_id: formData.class_id,
        school_year_id: activeYear!.id
      });
    }

    await loadStudents();
    setView('list');

  } catch (error: any) {
    console.error('Erreur:', error);
    alert("Erreur lors de la sauvegarde : " + error.message);
  } finally {
    setSaving(false);
  }
};

  const handleSendMessage = async () => {
    if (!selectedStudent || !messageSubject || !messageContent) {
      alert(t('students.alerts.fill_all_fields'));
      return;
    }

    try {
      setSending(true);

      if (messageRecipient === 'student') {
        const { error: messageError } = await supabase
          .from('messages')
          .insert({
            sender_id: user!.id,
            recipient_id: selectedStudent.id,
            student_id: selectedStudent.id,
            subject: messageSubject,
            content: messageContent
          });

        if (messageError) throw messageError;

        await supabase.from('notifications').insert({
          user_id: selectedStudent.id,
          type: 'message',
          title: t('students.notifications.new_message'),
          message: `${t('students.notifications.message_from')} ${user!.first_name} ${user!.last_name}`
        });
      } else {
        const { data: parentData } = await supabase
          .from('parent_students')
          .select('parent_id')
          .eq('student_id', selectedStudent.id);

        if (!parentData || parentData.length === 0) {
          alert(t('students.alerts.no_parent_found'));
          return;
        }

        for (const parent of parentData) {
          await supabase.from('messages').insert({
            sender_id: user!.id,
            recipient_id: parent.parent_id,
            student_id: selectedStudent.id,
            school_year_id: activeYear?.id,
            subject: messageSubject,
            content: messageContent
          });

          await supabase.from('notifications').insert({
            user_id: parent.parent_id,
            type: 'message',
            title: t('students.notifications.new_message'),
            message: `${t('students.notifications.message_from')} ${user!.first_name} ${user!.last_name} ${t('students.notifications.concerning')} ${selectedStudent.first_name}`
          });
        }
      }

      alert(t('students.alerts.message_sent'));
      setMessageSubject('');
      setMessageContent('');
    } catch (error) {
      console.error('Error sending message:', error);
      alert(t('students.alerts.error_sending_message'));
    } finally {
      setSending(false);
    }
  };

  const handleDownloadTemplate = () => {
    const csv = [
      [t('students.csv.first_name'), t('students.csv.last_name'), t('students.csv.email'), t('students.csv.phone'), t('students.csv.address'), t('students.csv.date_of_birth'), t('students.csv.gender')].join(','),
      ['Jean', 'Dupont', 'jean.dupont@example.com', '0123456789', '123 Rue de Paris', '2010-05-15', 'M'].join(','),
      ['Marie', 'Martin', 'marie.martin@example.com', '0987654321', '456 Avenue de Lyon', '2011-08-22', 'F'].join(',')
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = t('students.csv.filename');
    link.click();
    URL.revokeObjectURL(url);
  };

  const loadSchoolYears = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase.rpc('get_school_years', {
        p_user_id: user.id
      });

      if (error) throw error;

      const years = Array.isArray(data) ? data : (data ? JSON.parse(data) : []);
      setSchoolYears(years || []);
    } catch (error) {
      console.error('Error loading school years:', error);
    }
  };

  const proceedToMapping = async () => {
    if (!targetYearForDuplication || selectedStudentsForDuplication.length === 0) {
      alert(t('admin.duplication.selectStudentsAndYear'));
      return;
    }

    try {
      const { data: classes, error: classesError } = await supabase.rpc('get_classes_for_school_year', {
        p_school_id: school!.id,
        p_school_year_id: targetYearForDuplication
      });

      if (classesError) throw classesError;

      if (!classes || classes.length === 0) {
        alert('Aucune classe trouvée dans l\'année cible. Veuillez d\'abord créer des classes.');
        return;
      }

      setTargetClasses(classes);
      setDuplicationStep('map');
    } catch (error) {
      console.error('Error loading target classes:', error);
      alert('Erreur lors du chargement des classes cibles');
    }
  };

  const handleDuplicateStudents = async () => {
    console.log('=== STARTING DUPLICATION ===');
    console.log('Selected students:', selectedStudentsForDuplication);
    console.log('Target year ID:', targetYearForDuplication);
    console.log('Class mapping:', classMapping);

    if (!targetYearForDuplication || selectedStudentsForDuplication.length === 0) {
      alert(t('admin.duplication.selectStudentsAndYear'));
      return;
    }

    if (Object.keys(classMapping).length === 0) {
      alert('Veuillez mapper au moins une classe');
      return;
    }

    try {

      let successCount = 0;
      let skippedCount = 0;
      let errorCount = 0;

      for (const studentId of selectedStudentsForDuplication) {
        const student = students.find(s => s.id === studentId);

        if (!student) {
          console.log(`Student not found: ${studentId}`);
          skippedCount++;
          continue;
        }

        if (!student.class) {
          console.log(`Student ${student.first_name} ${student.last_name} has no class assigned`);
          skippedCount++;
          continue;
        }

        const targetClassId = classMapping[student.class.id];

        if (!targetClassId) {
          console.log(`No mapping defined for class ${formatClassName(student.class.name, student.class.level)}. Skipping ${student.first_name} ${student.last_name}`);
          skippedCount++;
          continue;
        }

        const targetClass = targetClasses.find(c => c.id === targetClassId);
        console.log(`Enrolling ${student.first_name} ${student.last_name} from ${formatClassName(student.class.name, student.class.level)} to ${targetClass ? formatClassName(targetClass.name, targetClass.level) : 'unknown'}`);

        const { data: enrollResult, error: enrollError } = await supabase.rpc('enroll_student', {
          p_student_id: studentId,
          p_class_id: targetClassId,
          p_school_year_id: targetYearForDuplication
        });

        console.log('Enroll result:', enrollResult);
        console.log('Enroll error:', enrollError);

        if (enrollError) {
          console.error('Error enrolling student:', enrollError);
          errorCount++;
        } else if (enrollResult && !enrollResult.success) {
          console.log(`Élève ${student.first_name} ${student.last_name} déjà inscrit ou erreur: ${enrollResult.error}`);
          skippedCount++;
        } else {
          console.log(`Successfully enrolled ${student.first_name} ${student.last_name} in ${targetClass.name}`);
          successCount++;
        }
      }

      const targetYear = schoolYears.find(y => y.id === targetYearForDuplication);
      let message = `${successCount} élève(s) dupliqué(s) avec succès vers ${targetYear?.name || 'l\'année cible'}`;
      if (skippedCount > 0) {
        message += `\n${skippedCount} élève(s) ignoré(s) (déjà inscrit ou classe non trouvée)`;
      }
      if (errorCount > 0) {
        message += `\n${errorCount} erreur(s) rencontrée(s)`;
      }

      alert(message);
      setShowDuplicateModal(false);
      setSelectedStudentsForDuplication([]);
      setTargetYearForDuplication('');
      setSearchQuery('');
      setDuplicationClassFilter('all');
      setDuplicationStep('select');
      setClassMapping({});
      setTargetClasses([]);
      loadStudents();
    } catch (error: any) {
      console.error('Error duplicating students:', error);
      alert(t('admin.duplication.error') + ': ' + error.message);
    }
  };

  if (loading) {
    return <div className="text-xl text-slate-600">{t('common.loading')}</div>;
  }

  if (view === 'create' || view === 'edit') {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
          <div className="flex items-center space-x-3 mb-2">
            <GraduationCap className="w-10 h-10" />
            <h1 className="text-4xl font-bold">
              {view === 'create' ? t('students.create_title') : t('students.edit_title')}
            </h1>
          </div>
          <p className="text-xl opacity-90">{t('students.form_subtitle')}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('students.labels.first_name')} *</label>
              <input
                type="text"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder={t('students.placeholders.first_name')}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('students.labels.last_name')} *</label>
              <input
                type="text"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder={t('students.placeholders.last_name')}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('students.labels.phone')}</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder={t('students.placeholders.phone')}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('students.labels.date_of_birth')}</label>
              <input
                type="date"
                value={formData.date_of_birth}
                onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('students.labels.gender')}</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="M">{t('students.gender.male')}</option>
                <option value="F">{t('students.gender.female')}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('students.labels.class')}</label>
              <select
                value={formData.class_id}
                onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{t('students.placeholders.select_class')}</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {formatClassName(cls.name, cls.level)}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('students.labels.address')}</label>
              <textarea
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder={t('students.placeholders.address')}
                rows={3}
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6 mt-6">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              {view === 'create' ? 'Informations du Parent' : 'Parent / Tuteur'}
            </h3>
            {view === 'edit' && (
              <p className="text-sm text-slate-500 mb-4">
                Saisissez l'email d'un compte parent existant pour le lier à cet élève.
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Email du Parent {view === 'create' ? '*' : ''}
                </label>
                <input
                  type="email"
                  value={formData.parent_email}
                  onChange={(e) => setFormData({ ...formData, parent_email: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="parent@example.com"
                />
              </div>

              {view === 'create' && (
                <>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Prénom du Parent</label>
                    <input
                      type="text"
                      value={formData.parent_first_name}
                      onChange={(e) => setFormData({ ...formData, parent_first_name: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Prénom"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Nom du Parent</label>
                    <input
                      type="text"
                      value={formData.parent_last_name}
                      onChange={(e) => setFormData({ ...formData, parent_last_name: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Nom"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Téléphone du Parent</label>
                    <input
                      type="tel"
                      value={formData.parent_phone}
                      onChange={(e) => setFormData({ ...formData, parent_phone: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="+212 6XX XXX XXX"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex space-x-3 mt-6">
            <button
              onClick={handleSaveStudent}
              disabled={saving}
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              <span>{saving ? t('students.buttons.saving') : t('students.buttons.save')}</span>
            </button>
            <button
              onClick={() => setView('list')}
              className="px-6 py-3 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 font-bold"
            >
              {t('students.buttons.cancel')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'details' && selectedStudent) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <GraduationCap className="w-10 h-10" />
                <h1 className="text-4xl font-bold">
                  {selectedStudent.first_name} {selectedStudent.last_name}
                </h1>
              </div>
              <p className="text-xl opacity-90">
                {selectedStudent.class ? formatClassName(selectedStudent.class.name, selectedStudent.class.level) : t('students.details.no_class')} - {selectedStudent.email}
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => handleDeleteStudent(selectedStudent.id)}
                className="flex items-center space-x-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-bold"
              >
                <Trash2 className="w-5 h-5" />
                <span>{t('students.buttons.delete') || 'Supprimer'}</span>
              </button>
              <button
                onClick={() => setView('list')}
                className="px-6 py-3 bg-white text-slate-900 rounded-lg hover:bg-slate-100 font-bold"
              >
                {t('students.buttons.back')}
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="border-b border-slate-200">
            <div className="flex space-x-1 p-2">
              <button
                onClick={() => setDetailsTab('info')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-bold transition-colors ${
                  detailsTab === 'info' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <User className="w-4 h-4" />
                <span>{t('students.tabs.info')}</span>
              </button>
              <button
                onClick={() => setDetailsTab('grades')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-bold transition-colors ${
                  detailsTab === 'grades' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>{t('students.tabs.grades')}</span>
              </button>
              <button
                onClick={() => setDetailsTab('absences')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-bold transition-colors ${
                  detailsTab === 'absences' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <AlertCircle className="w-4 h-4" />
                <span>{t('students.tabs.absences')}</span>
              </button>
              <button
                onClick={() => setDetailsTab('bulletins')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-bold transition-colors ${
                  detailsTab === 'bulletins' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>{t('students.tabs.bulletins')}</span>
              </button>
              <button
                onClick={() => setDetailsTab('messages')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-bold transition-colors ${
                  detailsTab === 'messages' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t('students.tabs.messages')}</span>
              </button>
            </div>
          </div>

          <div className="p-6">
            {detailsTab === 'info' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-start space-x-3">
                    <User className="w-5 h-5 text-slate-500 mt-1" />
                    <div>
                      <p className="text-sm font-bold text-slate-500 uppercase">{t('students.info_labels.full_name')}</p>
                      <p className="text-lg font-semibold text-slate-900">
                        {selectedStudent.first_name} {selectedStudent.last_name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <Mail className="w-5 h-5 text-slate-500 mt-1" />
                    <div>
                      <p className="text-sm font-bold text-slate-500 uppercase">{t('students.info_labels.email')}</p>
                      <p className="text-lg text-slate-900">{selectedStudent.email}</p>
                    </div>
                  </div>

                  {selectedStudent.phone && (
                    <div className="flex items-start space-x-3">
                      <Phone className="w-5 h-5 text-slate-500 mt-1" />
                      <div>
                        <p className="text-sm font-bold text-slate-500 uppercase">{t('students.info_labels.phone')}</p>
                        <p className="text-lg text-slate-900">{selectedStudent.phone}</p>
                      </div>
                    </div>
                  )}

                  {selectedStudent.date_of_birth && (
                    <div className="flex items-start space-x-3">
                      <CalendarIcon className="w-5 h-5 text-slate-500 mt-1" />
                      <div>
                        <p className="text-sm font-bold text-slate-500 uppercase">{t('students.info_labels.date_of_birth')}</p>
                        <p className="text-lg text-slate-900">
                          {format(new Date(selectedStudent.date_of_birth), 'dd/MM/yyyy')}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start space-x-3">
                    <User className="w-5 h-5 text-slate-500 mt-1" />
                    <div>
                      <p className="text-sm font-bold text-slate-500 uppercase">{t('students.info_labels.gender')}</p>
                      <p className="text-lg text-slate-900">
                        {selectedStudent.gender === 'M' ? t('students.gender.male') : t('students.gender.female')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <BookOpen className="w-5 h-5 text-slate-500 mt-1" />
                    <div>
                      <p className="text-sm font-bold text-slate-500 uppercase">{t('students.info_labels.class')}</p>
                      <p className="text-lg text-slate-900">
                        {selectedStudent.class ? formatClassName(selectedStudent.class.name, selectedStudent.class.level) : t('students.info_labels.not_assigned')}
                      </p>
                    </div>
                  </div>

                  {selectedStudent.address && (
                    <div className="flex items-start space-x-3 md:col-span-2">
                      <MapPin className="w-5 h-5 text-slate-500 mt-1" />
                      <div>
                        <p className="text-sm font-bold text-slate-500 uppercase">{t('students.info_labels.address')}</p>
                        <p className="text-lg text-slate-900">{selectedStudent.address}</p>
                      </div>
                    </div>
                  )}
                </div>

                {selectedStudent.parents && selectedStudent.parents.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-slate-200">
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Parents</h3>
                    <div className="space-y-4">
                      {selectedStudent.parents.map((parent, index) => (
                        <div key={parent.id} className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <h4 className="font-bold text-blue-900 mb-3">Parent {index + 1}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex items-start space-x-3">
                              <User className="w-5 h-5 text-blue-600 mt-1" />
                              <div>
                                <p className="text-sm font-bold text-blue-700 uppercase">Nom complet</p>
                                <p className="text-base text-blue-900">
                                  {parent.first_name} {parent.last_name}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-start space-x-3">
                              <Mail className="w-5 h-5 text-blue-600 mt-1" />
                              <div>
                                <p className="text-sm font-bold text-blue-700 uppercase">Email</p>
                                <p className="text-base text-blue-900">{parent.email}</p>
                              </div>
                            </div>

                            {parent.phone && (
                              <div className="flex items-start space-x-3">
                                <Phone className="w-5 h-5 text-blue-600 mt-1" />
                                <div>
                                  <p className="text-sm font-bold text-blue-700 uppercase">Téléphone</p>
                                  <p className="text-base text-blue-900">{parent.phone}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

               <div className="pt-4 border-t border-slate-200 flex flex-wrap gap-3">
  {/* Modifier les infos */}
  <button
    onClick={() => handleEdit(selectedStudent)}
    className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold"
  >
    <Edit2 className="w-5 h-5" />
    <span>{t('students.buttons.edit_info')}</span>
  </button>

  {/* Réinitialiser mot de passe (ADMIN SEULEMENT) */}
  {hasAdminAccess(user) && (
    <button
      onClick={() => {
        if (confirm('Réinitialiser le mot de passe de cet élève ?')) {
          resetPassword(selectedStudent.id);
        }
      }}
      className="flex items-center space-x-2 px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-bold"
    >
      <Key className="w-5 h-5" />
      <span>Réinitialiser le mot de passe</span>
    </button>
  )}
</div>

              </div>
            )}

            {detailsTab === 'grades' && (
              <div>
                {loadingDetails ? (
                  <p className="text-slate-600">{t('common.loading')}</p>
                ) : studentGrades.length > 0 ? (
                  <div className="space-y-4">
                    {studentGrades.map((grade) => (
                      <div
                        key={grade.id}
                        className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex-1">
                          <p className="font-bold text-slate-900">{grade.exam.exam_name}</p>
                          <p className="text-sm text-slate-600">
                            {grade.exam.subject.name} - {t('students.grades.trimester')} {grade.exam.trimester}
                          </p>
                          <p className="text-sm text-slate-500">
                            {format(new Date(grade.exam.date), 'dd/MM/yyyy')} - {t('students.grades.coefficient')} {grade.exam.coefficient}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-3xl font-bold text-blue-600">{grade.grade_value.toFixed(2)}</p>
                          <p className="text-sm text-slate-500">/ 20</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-xl text-slate-600">{t('students.grades.no_grades')}</p>
                  </div>
                )}
              </div>
            )}
            {detailsTab === 'absences' && (
          <div>
            {loadingDetails ? (
              <p className="text-slate-600">{t('common.loading')}</p>
            ) : studentAbsences.length > 0 ? (
              <div className="space-y-3">
                {studentAbsences.map((absence) => (
                  <div
                    key={absence.id}
                    className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-bold text-slate-900">
                        {format(new Date(absence.date), 'dd/MM/yyyy')}
                      </p>
                      <p className="text-sm text-slate-600">{absence.period}</p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          absence.status === 'absent'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {absence.status === 'absent' ? t('students.absences.status.absent') : t('students.absences.status.late')}
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          absence.justification_status === 'approved'
                            ? 'bg-green-100 text-green-800'
                            : absence.justification_status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {absence.justification_status === 'approved'
                          ? t('students.absences.justification.approved')
                          : absence.justification_status === 'pending'
                          ? t('students.absences.justification.pending')
                          : t('students.absences.justification.not_justified')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <AlertCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-xl text-slate-600">{t('students.absences.no_absences')}</p>
              </div>
            )}
          </div>
        )}

        {detailsTab === 'bulletins' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-900">{t('students.bulletins.title')}</h3>
              {studentBulletins.length > 0 && (
                <select
                  value={selectedTrimester}
                  onChange={(e) => setSelectedTrimester(e.target.value)}
                  className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {studentBulletins.map((bulletin) => (
                    <option key={bulletin.period} value={bulletin.period.replace('T', '')}>
                      Trimestre {bulletin.period.replace('T', '')}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {loadingDetails ? (
              <div className="text-center py-12">
                <p className="text-slate-600">{t('common.loading')}</p>
              </div>
            ) : studentBulletins.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-xl text-slate-600">{t('students.bulletins.no_bulletins')}</p>
              </div>
            ) : (() => {
              const bulletin = studentBulletins.find(b => b.period === `T${selectedTrimester}`);
              if (!bulletin) return null;

              return (
                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-8">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex-1">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className="text-center">
                            <div className="text-sm text-slate-600 mb-2 font-bold uppercase">{t('students.bulletins.general_average')}</div>
                            <div className="text-5xl font-bold text-blue-600">
                              {bulletin.general_average.toFixed(2)}
                            </div>
                            <div className="text-slate-500 mt-1">/ 20</div>
                          </div>
                          <div className="text-center">
                            <div className="text-sm text-slate-600 mb-2 font-bold uppercase">{t('students.bulletins.ranking')}</div>
                            <div className="text-3xl font-bold text-slate-900">
                              {bulletin.class_rank} / {bulletin.total_students}
                            </div>
                            <div className="text-sm text-slate-500 mt-1">{t('students.bulletins.in_class')}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-sm text-slate-600 mb-2 font-bold uppercase">{t('students.bulletins.period')}</div>
                            <div className="text-2xl font-bold text-slate-900">
                              {t('students.bulletins.trimester')} {bulletin.period.replace('T', '')}
                            </div>
                            <div className="text-sm text-slate-500 mt-1">{activeYear?.name}</div>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDownloadBulletin(bulletin.id)}
                        className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors ml-6"
                      >
                        <Download className="w-5 h-5" />
                        <span>{t('students.bulletins.download_pdf')}</span>
                      </button>
                    </div>
                  </div>

                  {(bulletin.class_average != null || bulletin.min_average != null || bulletin.max_average != null) && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {bulletin.class_average != null && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                          <div className="text-sm text-slate-600 mb-1 font-bold">{t('students.bulletins.class_average')}</div>
                          <div className="text-2xl font-bold text-blue-600">{Number(bulletin.class_average).toFixed(2)}</div>
                        </div>
                      )}
                      {bulletin.max_average != null && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                          <div className="text-sm text-slate-600 mb-1 font-bold">{t('students.bulletins.best_average')}</div>
                          <div className="text-2xl font-bold text-green-600">{Number(bulletin.max_average).toFixed(2)}</div>
                        </div>
                      )}
                      {bulletin.min_average != null && (
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
                          <div className="text-sm text-slate-600 mb-1 font-bold">{t('students.bulletins.lowest_average')}</div>
                          <div className="text-2xl font-bold text-orange-600">{Number(bulletin.min_average).toFixed(2)}</div>
                        </div>
                      )}
                    </div>
                  )}

                  {bulletin.subjects && bulletin.subjects.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="text-lg font-bold text-slate-900">{t('students.bulletins.notes_by_subject')}</h4>
                      {bulletin.subjects.map((subject, idx) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
                          <div className="flex items-center justify-between mb-3">
                            <h5 className="text-base font-bold text-slate-800">{subject.subject_name}</h5>
                            <div className="text-right">
                              <p className="text-2xl font-bold text-blue-600">
                                {subject.average.toFixed(2)}
                              </p>
                              <p className="text-xs text-slate-500">{t('students.bulletins.average')}</p>
                            </div>
                          </div>

                          {subject.exams && subject.exams.length > 0 && (
                            <div className="overflow-x-auto mb-3">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="bg-slate-50">
                                    <th className="px-3 py-2 text-left font-bold">{t('students.bulletins.exam')}</th>
                                    <th className="px-3 py-2 text-center font-bold">{t('students.bulletins.grade')}</th>
                                    <th className="px-3 py-2 text-center font-bold">{t('students.bulletins.coef')}</th>
                                    <th className="px-3 py-2 text-center font-bold">{t('students.bulletins.class_avg')}</th>
                                    <th className="px-3 py-2 text-center font-bold">{t('students.bulletins.min')}</th>
                                    <th className="px-3 py-2 text-center font-bold">{t('students.bulletins.max')}</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {subject.exams.map((exam, examIdx) => (
                                    <tr key={examIdx} className="border-t border-slate-100">
                                      <td className="px-3 py-2">{exam.exam_name}</td>
                                      <td className="px-3 py-2 text-center font-semibold">
                                        {exam.grade_value.toFixed(2)}
                                      </td>
                                      <td className="px-3 py-2 text-center">{exam.coefficient}</td>
                                      <td className="px-3 py-2 text-center">
                                        {exam.class_average !== undefined ? exam.class_average.toFixed(2) : '-'}
                                      </td>
                                      <td className="px-3 py-2 text-center">
                                        {exam.min_grade !== undefined ? exam.min_grade.toFixed(2) : '-'}
                                      </td>
                                      <td className="px-3 py-2 text-center">
                                        {exam.max_grade !== undefined ? exam.max_grade.toFixed(2) : '-'}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {subject.appreciation && (
                            <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                              <p className="text-xs font-bold text-slate-600 mb-1">Appréciation du professeur</p>
                              <p className="text-sm text-slate-700">{subject.appreciation}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {bulletin.teacher_appreciation && (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-6">
                      <h4 className="text-sm font-bold text-slate-700 mb-2">Appréciation générale</h4>
                      <p className="text-slate-700">{bulletin.teacher_appreciation}</p>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {detailsTab === 'messages' && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('students.messages.recipient')}</label>
              <select
                value={messageRecipient}
                onChange={(e) => setMessageRecipient(e.target.value as 'student' | 'parents')}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="student">{t('students.messages.student')}</option>
                <option value="parents">{t('students.messages.parents')}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('students.messages.subject')}</label>
              <input
                type="text"
                value={messageSubject}
                onChange={(e) => setMessageSubject(e.target.value)}
                placeholder={t('students.messages.subject_placeholder')}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('students.messages.message')}</label>
              <textarea
                value={messageContent}
                onChange={(e) => setMessageContent(e.target.value)}
                placeholder={t('students.messages.message_placeholder')}
                rows={6}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            <button
              onClick={handleSendMessage}
              disabled={sending || !messageSubject || !messageContent}
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
              <span>{sending ? t('students.messages.sending') : t('students.messages.send')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  </div>
);
    }
return (
<div className="space-y-6">
<div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
<div className="flex items-center justify-between">
<div>
<div className="flex items-center space-x-3 mb-2">
<GraduationCap className="w-10 h-10" />
<h1 className="text-4xl font-bold">{t('students.title')}</h1>
</div>
<p className="text-xl opacity-90">{t('students.subtitle')}</p>
</div>
<div className="flex space-x-3">
{hasAdminAccess(user) && (
<>
<button
  onClick={() => setShowBulkImport(true)}
  className="flex items-center space-x-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-bold shadow-lg"
>
<Upload className="w-5 h-5" />
<span>{t('students.buttons.bulk_import')}</span>
</button>
<button
  onClick={handleExportCSV}
  className="flex items-center space-x-2 px-6 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-bold shadow-lg"
>
<Download className="w-5 h-5" />
<span>{t('students.buttons.download_list')}</span>
</button>
<button
             onClick={() => {
               setSelectedStudentsForDuplication([]);
               setTargetYearForDuplication('');
               setSearchQuery('');
               setShowDuplicateModal(true);
             }}
             className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-bold shadow-lg"
           >
<Copy className="w-5 h-5" />
<span>{t('admin.duplication.duplicate')}</span>
</button>
<button
             onClick={handleCreate}
             className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold shadow-lg"
           >
<Plus className="w-5 h-5" />
<span>{t('students.buttons.new_student')}</span>
</button>
</>
)}
</div>
</div>
</div>

  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-4">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="text-sm font-bold text-blue-900 mb-1">{t('students.total_students')}</div> 
        <div className="text-3xl font-bold text-blue-600">{students.length}</div>
      </div>
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="text-sm font-bold text-green-900 mb-1">{t('students.activated_accounts')}</div>
        <div className="text-3xl font-bold text-green-600">
          {students.filter(s => !s.temporary_password).length}
        </div>
      </div>
      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
        <div className="text-sm font-bold text-orange-900 mb-1">{t('students.not_activated')}</div>
        <div className="text-3xl font-bold text-orange-600">
          {students.filter(s => s.temporary_password).length}
        </div>
      </div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <input
        type="text"
        placeholder={t('students.searchPlaceholder')}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
      />
      <select
        value={accountStatusFilter}
        onChange={(e) => setAccountStatusFilter(e.target.value as 'all' | 'activated' | 'pending')}
        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
      >
        <option value="all">{t('students.all_accounts')}</option>
        <option value="activated">{t('students.activated_accounts')}</option>
        <option value="pending">{t('students.not_activated')}</option>
      </select>
      <select
        value={levelFilter}
        onChange={(e) => {
          setLevelFilter(e.target.value);
          setClassFilter('all');
        }}
        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
      >
        <option value="all">{t('students.all_levels')}</option>
        {availableLevels.map(level => (
          <option key={level} value={level}>{level}</option>
        ))}
      </select>
      <select
        value={classFilter}
        onChange={(e) => setClassFilter(e.target.value)}
        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
      >
        <option value="all">{t('students.all_classes')}</option>
        {filteredClassesForFilter.map(cls => (
          <option key={cls.id} value={cls.id}>{formatClassName(cls.name, cls.level)}</option>
        ))}
      </select>
    </div>
  </div>

  {students.length > 0 ? (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {(selectedStudentsForDeletion.length > 0 || selectedStudentsForEmail.length > 0) && (
        <div className="border-b border-slate-200 px-6 py-3 space-y-2">
          {selectedStudentsForEmail.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 flex items-center justify-between">
              <span className="text-sm font-bold text-blue-900">
                {selectedStudentsForEmail.length} 
              </span>
              <button
                onClick={handleBulkSendCredentials}
                disabled={sendingEmails}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold disabled:opacity-50"
              >
                <Mail className="w-4 h-4" />
                <span>{t('students.buttons.send_emails_selection')}</span>
              </button>
            </div>
          )}
          {selectedStudentsForDeletion.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-center justify-between">
              <span className="text-sm font-bold text-red-900">
                {selectedStudentsForDeletion.length} 
              </span>
              <button
                onClick={handleBulkDeleteStudents}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-bold"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t('students.buttons.delete_selection')}</span>
              </button>
            </div>
          )}
        </div>
      )}
      <table className="w-full">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            <th className="px-6 py-3 text-left">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={students.length > 0 && selectedStudentsForEmail.length === students.filter(student => {
                      const matchesSearch = searchTerm === '' ||
                        student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        student.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (student.class?.name || '').toLowerCase().includes(searchTerm.toLowerCase());
                      const isActivated = !student.temporary_password;
                      const matchesStatus = accountStatusFilter === 'all' ||
                        (accountStatusFilter === 'activated' && isActivated) ||
                        (accountStatusFilter === 'pending' && !isActivated);
                      const matchesLevel = levelFilter === 'all' ||
                        (student.class && student.class.level === levelFilter);
                      const matchesClass = classFilter === 'all' ||
                        (student.class && student.class.id === classFilter);
                      return matchesSearch && matchesStatus && matchesLevel && matchesClass;
                    }).length}
                    onChange={toggleAllStudentsForEmail}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <Mail className="w-3 h-3 text-blue-600" />
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={students.length > 0 && selectedStudentsForDeletion.length === students.filter(student => {
                  const matchesSearch = searchTerm === '' ||
                    student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    student.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (student.class?.name || '').toLowerCase().includes(searchTerm.toLowerCase());
                  const isActivated = !student.temporary_password;
                  const matchesStatus = accountStatusFilter === 'all' ||
                    (accountStatusFilter === 'activated' && isActivated) ||
                    (accountStatusFilter === 'pending' && !isActivated);
                  const matchesLevel = levelFilter === 'all' ||
                    (student.class && student.class.level === levelFilter);
                  const matchesClass = classFilter === 'all' ||
                    (student.class && student.class.id === classFilter);
                  return matchesSearch && matchesStatus && matchesLevel && matchesClass;
                }).length}
                onChange={toggleAllStudents}
                className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
              />
              <Trash2 className="w-3 h-3 text-red-600" />
            </div>
          </div>
        </th>
            <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('students.table.name')}
            </th>
            <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('students.table.class')}
            </th>
            <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('students.table.account_status')}
            </th>
            <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('students.table.identifiers')}
            </th>
            <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('students.table.gender')}
            </th>
            <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('students.table.actions')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {students
            .filter(student => {
              const matchesSearch = searchTerm === '' ||
                student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                student.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (student.class?.name || '').toLowerCase().includes(searchTerm.toLowerCase());

              const isActivated = !student.temporary_password;
              const matchesStatus = accountStatusFilter === 'all' ||
                (accountStatusFilter === 'activated' && isActivated) ||
                (accountStatusFilter === 'pending' && !isActivated);

              const matchesLevel = levelFilter === 'all' ||
                (student.class && student.class.level === levelFilter);

              const matchesClass = classFilter === 'all' ||
                (student.class && student.class.id === classFilter);

              return matchesSearch && matchesStatus && matchesLevel && matchesClass;
            })
            .map((student) => (
            <tr key={student.id} className="hover:bg-slate-50 transition-colors">
              <td className="px-6 py-4">
                <div className="space-y-2">
                  <input
                    type="checkbox"
                    checked={selectedStudentsForEmail.includes(student.id)}
                    onChange={() => toggleStudentSelectionForEmail(student.id)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    title="Sélectionner pour envoi d'email"
                  />
                  <input
                    type="checkbox"
                    checked={selectedStudentsForDeletion.includes(student.id)}
                    onChange={() => toggleStudentSelection(student.id)}
                    className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                    title="Sélectionner pour suppression"
                  />
                </div>
              </td>
              <td className="px-6 py-4 text-sm font-semibold text-slate-900">
                {student.first_name} {student.last_name}
              </td>
              <td className="px-6 py-4 text-sm text-slate-600">
                {student.class ? (
                  <span className="font-semibold text-blue-600">
                    {formatClassName(student.class.name, student.class.level)}
                  </span>
                ) : (
                  <span className="text-orange-600 font-semibold">Non assigné</span>
                )}
              </td>
              <td className="px-6 py-4 text-sm">
                {student.temporary_password ? (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-800">
                    <AlertCircle className="w-3 h-3 mr-1" />
                    Non activé
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Activé
                  </span>
                )}
              </td>
              <td className="px-6 py-4 text-sm">
                {student.temporary_password ? (
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <User className="w-3 h-3 text-slate-500" />
                      <span className="text-xs font-mono text-slate-900 font-bold">{student.username}</span>
                      <button
                        onClick={() => {
                          if (student.username) {
                            navigator.clipboard.writeText(student.username);
                            alert('Identifiant copié!');
                          }
                        }}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-slate-500">MDP:</span>
                      <span className="text-xs font-mono text-slate-900 font-bold">{student.p_new_password}</span>
                      <button
                        onClick={() => {
                          if (student.temporary_password) {
                            navigator.clipboard.writeText(student.temporary_password);
                            alert('Mot de passe copié!');
                          }
                        }}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Activé</span>
                )}
              </td>
              <td className="px-6 py-4 text-sm text-slate-600">
                {student.gender === 'M' ? 'M' : 'F'}
              </td>
              <td className="px-6 py-4 text-sm">
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleViewDetails(student)}
                    className="flex items-center space-x-1 px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{t('students.buttons.view')}</span>
                  </button>
                  {hasAdminAccess(user) && (
                    <>
                      <button
                        onClick={() => handleEdit(student)}
                        className="flex items-center space-x-1 px-3 py-1 bg-slate-600 text-white rounded-lg hover:bg-slate-700 font-bold transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                        <span>{t('students.buttons.edit')}</span>
                      </button>
                      <button
                        onClick={() => handleDeleteStudent(student.id)}
                        className="flex items-center space-x-1 px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 font-bold transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{t('students.buttons.delete') || 'Suppr.'}</span>
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
      <GraduationCap className="w-16 h-16 text-slate-300 mx-auto mb-4" />
      <p className="text-xl text-slate-600">{t('students.no_students')}</p>
    </div>
  )}

  {showDuplicateModal && (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-gray-900 mb-4">
          {duplicationStep === 'select' ? t('admin.duplication.duplicateStudents') : 'Mapper les classes'}
        </h3>

        {duplicationStep === 'select' ? (
          <>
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

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Filtrer par classe
                </label>
                <select
                  value={duplicationClassFilter}
                  onChange={(e) => setDuplicationClassFilter(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Toutes les classes</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>{formatClassName(c.name, c.level)}</option>
                  ))}
                  <option value="none">Sans classe</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('admin.duplication.searchStudents')}
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('admin.duplication.searchPlaceholder')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  {t('admin.duplication.selectStudents')} ({selectedStudentsForDuplication.length} {t('admin.duplication.selected')})
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const filteredStudents = students.filter(student => {
                      const matchesClass = duplicationClassFilter === 'all' ||
                        (duplicationClassFilter === 'none' ? !student.class : student.class?.id === duplicationClassFilter);
                      const matchesSearch = searchQuery === '' ||
                        student.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        student.last_name.toLowerCase().includes(searchQuery.toLowerCase());
                      return matchesClass && matchesSearch;
                    });
                    const filteredIds = filteredStudents.map(s => s.id);
                    const allSelected = filteredIds.every(id => selectedStudentsForDuplication.includes(id));
                    if (allSelected) {
                      setSelectedStudentsForDuplication(
                        selectedStudentsForDuplication.filter(id => !filteredIds.includes(id))
                      );
                    } else {
                      setSelectedStudentsForDuplication([
                        ...new Set([...selectedStudentsForDuplication, ...filteredIds])
                      ]);
                    }
                  }}
                  className="text-sm px-3 py-1 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 font-medium transition-colors"
                >
                  {(() => {
                    const filteredStudents = students.filter(student => {
                      const matchesClass = duplicationClassFilter === 'all' ||
                        (duplicationClassFilter === 'none' ? !student.class : student.class?.id === duplicationClassFilter);
                      const matchesSearch = searchQuery === '' ||
                        student.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        student.last_name.toLowerCase().includes(searchQuery.toLowerCase());
                      return matchesClass && matchesSearch;
                    });
                    const allSelected = filteredStudents.length > 0 && filteredStudents.every(s => selectedStudentsForDuplication.includes(s.id));
                    return allSelected ? 'Tout désélectionner' : 'Tout sélectionner';
                  })()}
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto border border-gray-300 rounded-lg p-3 space-y-2">
                {students
                  .filter(student => {
                    const matchesClass = duplicationClassFilter === 'all' ||
                      (duplicationClassFilter === 'none' ? !student.class : student.class?.id === duplicationClassFilter);
                    const matchesSearch = searchQuery === '' ||
                      student.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      student.last_name.toLowerCase().includes(searchQuery.toLowerCase());
                    return matchesClass && matchesSearch;
                  })
                  .map((student) => (
                  <label key={student.id} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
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
                    <span>{student.first_name} {student.last_name} {student.class ? `(${formatClassName(student.class.name, student.class.level)})` : ''}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={proceedToMapping}
                disabled={!targetYearForDuplication || selectedStudentsForDuplication.length === 0}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Suivant : Mapper les classes
              </button>
              <button
                onClick={() => {
                  setShowDuplicateModal(false);
                  setSelectedStudentsForDuplication([]);
                  setTargetYearForDuplication('');
                  setSearchQuery('');
                  setDuplicationStep('select');
                  setClassMapping({});
                  setTargetClasses([]);
                }}
            className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-bold"
          >
            {t('common.cancel')}
          </button>
        </div>
          </>
        ) : (
          <>
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-4">
                Sélectionnez la classe cible dans l'année {schoolYears.find(y => y.id === targetYearForDuplication)?.name} pour chaque classe source.
              </p>

              {Array.from(new Set(
                students
                  .filter(s => selectedStudentsForDuplication.includes(s.id) && s.class)
                  .map(s => s.class!.id)
              )).map(classId => {
                const sourceClass = classes.find(c => c.id === classId);
                if (!sourceClass) return null;

                const studentsInClass = students.filter(s =>
                  selectedStudentsForDuplication.includes(s.id) && s.class?.id === classId
                );

                return (
                  <div key={classId} className="mb-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-bold text-gray-900">{formatClassName(sourceClass.name, sourceClass.level)}</h4>
                        <p className="text-sm text-gray-600">{studentsInClass.length} élève(s) sélectionné(s)</p>
                      </div>
                      <span className="text-gray-400">→</span>
                    </div>

                    <select
                      value={classMapping[classId] || ''}
                      onChange={(e) => setClassMapping({ ...classMapping, [classId]: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Sélectionnez une classe cible</option>
                      {targetClasses.map(tc => (
                        <option key={tc.id} value={tc.id}>
                          {formatClassName(tc.name, tc.level)}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setDuplicationStep('select');
                  setClassMapping({});
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-bold"
              >
                Retour
              </button>
              <button
                onClick={handleDuplicateStudents}
                disabled={Object.keys(classMapping).length === 0}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-bold disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {t('admin.duplication.duplicate')}
              </button>
              <button
                onClick={() => {
                  setShowDuplicateModal(false);
                  setSelectedStudentsForDuplication([]);
                  setTargetYearForDuplication('');
                  setSearchQuery('');
                  setDuplicationStep('select');
                  setClassMapping({});
                  setTargetClasses([]);
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-bold"
              >
                {t('common.cancel')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )}

  {showBulkImport && (
    <BulkStudentImport
      onClose={() => setShowBulkImport(false)}
      onSuccess={() => {
        loadStudents();
        setShowBulkImport(false);
      }}
      classes={classes}
    />
  )}

  {showCredentialsModal && generatedCredentials && (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-2">Inscription réussie!</h3>
          <p className="text-slate-600">L'élève {generatedCredentials.studentName} a été inscrit avec succès</p>
          {generatedCredentials.isNewParent && (
            <p className="text-sm text-green-600 mt-1">Un nouveau compte parent a été créé</p>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <div className="border-2 border-blue-200 rounded-lg p-4 bg-blue-50">
            <h4 className="font-bold text-blue-900 mb-3 flex items-center">
              <GraduationCap className="w-5 h-5 mr-2" />
              Identifiants Élève
            </h4>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Identifiant</label>
                <div className="flex items-center space-x-2 mt-1">
                  <div className="flex-1 font-mono text-sm font-bold text-slate-900 bg-white rounded px-3 py-2 border border-slate-200">
                    {generatedCredentials.username}
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generatedCredentials.username);
                      alert('Copié!');
                    }}
                    className="p-2 text-blue-600 hover:bg-blue-100 rounded"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Mot de passe</label>
                <div className="flex items-center space-x-2 mt-1">
                  <div className="flex-1 font-mono text-sm font-bold text-red-600 bg-white rounded px-3 py-2 border border-slate-200">
                    {generatedCredentials.password}
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generatedCredentials.password);
                      alert('Copié!');
                    }}
                    className="p-2 text-blue-600 hover:bg-blue-100 rounded"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-2 border-purple-200 rounded-lg p-4 bg-purple-50">
            <h4 className="font-bold text-purple-900 mb-3 flex items-center">
              <User className="w-5 h-5 mr-2" />
              Identifiants Parent
            </h4>
            {generatedCredentials.isNewParent ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Email</label>
                  <div className="flex items-center space-x-2 mt-1">
                    <div className="flex-1 font-mono text-sm font-bold text-slate-900 bg-white rounded px-3 py-2 border border-slate-200 truncate">
                      {generatedCredentials.parentEmail}
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(generatedCredentials.parentEmail);
                        alert('Copié!');
                      }}
                      className="p-2 text-purple-600 hover:bg-purple-100 rounded"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Mot de passe</label>
                  <div className="flex items-center space-x-2 mt-1">
                    <div className="flex-1 font-mono text-sm font-bold text-red-600 bg-white rounded px-3 py-2 border border-slate-200">
                      {generatedCredentials.parentPassword}
                    </div>
                    <button
                      onClick={() => {
                        if (generatedCredentials.parentPassword) {
                          navigator.clipboard.writeText(generatedCredentials.parentPassword);
                          alert('Copié!');
                        }
                      }}
                      className="p-2 text-purple-600 hover:bg-purple-100 rounded"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-slate-600 bg-white rounded-lg p-3 border border-slate-200">
                Ce parent possède déjà un compte. Les identifiants ont été envoyés par email à <span className="font-bold">{generatedCredentials.parentEmail}</span>
              </div>
            )}
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-yellow-900">
            <strong>Important:</strong> Un email de bienvenue a été envoyé à {generatedCredentials.parentEmail} avec tous les identifiants.
            Lors de la première connexion, chaque utilisateur devra obligatoirement changer son mot de passe temporaire.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              generateWelcomeSheetPDF({
                schoolName: school!.name,
                studentName: generatedCredentials.studentName,
                studentUsername: generatedCredentials.username,
                studentPassword: generatedCredentials.password,
                parentName: generatedCredentials.parentName,
                parentEmail: generatedCredentials.parentEmail,
                parentPassword: generatedCredentials.parentPassword || 'Compte existant',
                className: classes.find(c => c.id === formData.class_id)?.name
              });
            }}
            className="flex items-center justify-center space-x-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-bold"
          >
            <FileText className="w-5 h-5" />
            <span>Télécharger PDF</span>
          </button>
          <button
            onClick={() => {
              setShowCredentialsModal(false);
              setGeneratedCredentials(null);
            }}
            className="px-4 py-3 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 font-bold"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  )}
</div>
  );
}