import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, FileText, ClipboardList, Calendar, Plus, X, Check, Save, BookOpen, TrendingUp } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSchoolYear } from '../../contexts/SchoolYearContext';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface ClassInfo {
  id: string;
  name: string;
  level: string;
  students: Array<{
    id: string;
    user: {
      first_name: string;
      last_name: string;
    };
  }>;
  subject: {
    id: string;
    name: string;
    code: string;
    color: string;
  };
}

interface Assignment {
  id: string;
  title: string;
  description: string;
  due_date: string;
  max_points: number;
  subject: { name: string; color: string };
  classes: Array<{ class: { name: string } }>;
  submissions_count: number;
}

export default function TeacherDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [activeView, setActiveView] = useState<'overview' | 'classes' | 'grades' | 'attendance' | 'assignments'>('overview');
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [stats, setStats] = useState({
    classesCount: 0,
    studentsCount: 0,
    pendingGrades: 0,
    activeAssignments: 0,
  });
  const [loading, setLoading] = useState(true);

  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);

  const [gradeForm, setGradeForm] = useState({
    student_id: '',
    title: '',
    grade_value: '',
    coefficient: '1',
    grade_type: 'test',
    date: format(new Date(), 'yyyy-MM-dd'),
    trimester: 1,
  });

  const [attendanceDate, setAttendanceDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [attendanceData, setAttendanceData] = useState<Record<string, string>>({});

  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    description: '',
    due_date: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    max_points: '20',
    class_ids: [] as string[],
  });

  useEffect(() => {
    if (yearLoading) return;

    loadDashboardData();
  }, [activeYear, yearLoading]);

  const loadDashboardData = async () => {
    if (!activeYear) return;

    try {
      const { data: teacherAssignments } = await supabase
        .from('teacher_assignments')
        .select(`
          id,
          class:classes(id, name, level),
          subject:subjects(id, name, code, color)
        `)
        .eq('teacher_id', user!.id)
        .eq('school_year_id', activeYear.id);

      const classesWithStudents = await Promise.all(
        (teacherAssignments || []).map(async (ta) => {
          const { data: enrollments } = await supabase
            .from('class_enrollments')
            .select('student_id')
            .eq('class_id', ta.class.id)
            .eq('school_year_id', activeYear.id);

          const studentIds = enrollments?.map(e => e.student_id) || [];

          const { data: students } = studentIds.length > 0
            ? await supabase
                .from('students')
                .select(`
                  id,
                  user:users!students_id_fkey(first_name, last_name)
                `)
                .in('id', studentIds)
            : { data: [] };

          return {
            id: ta.class.id,
            name: ta.class.name,
            level: ta.class.level,
            subject: ta.subject,
            students: students || [],
          };
        })
      );

      const { data: assignmentsData } = await supabase
        .from('assignments')
        .select(`
          *,
          subject:subjects(name, color),
          classes:assignment_classes(class:classes(name))
        `)
        .eq('teacher_id', user!.id)
        .eq('school_year_id', activeYear.id)
        .order('due_date', { ascending: false });

      const assignmentsWithCounts = await Promise.all(
        (assignmentsData || []).map(async (assignment) => {
          const { count } = await supabase
            .from('assignment_submissions')
            .select('*', { count: 'exact', head: true })
            .eq('assignment_id', assignment.id);

          return {
            ...assignment,
            submissions_count: count || 0,
          };
        })
      );

      setClasses(classesWithStudents);
      setAssignments(assignmentsWithCounts);

      const totalStudents = classesWithStudents.reduce((sum, c) => sum + c.students.length, 0);

      setStats({
        classesCount: classesWithStudents.length,
        studentsCount: totalStudents,
        pendingGrades: 0,
        activeAssignments: assignmentsWithCounts.length,
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !activeYear) return;

    try {
      await supabase.from('grades').insert({
        student_id: gradeForm.student_id,
        subject_id: selectedClass.subject.id,
        class_id: selectedClass.id,
        teacher_id: user!.id,
        school_year_id: activeYear.id,
        title: gradeForm.title,
        grade_value: parseFloat(gradeForm.grade_value),
        coefficient: parseInt(gradeForm.coefficient),
        grade_type: gradeForm.grade_type,
        date: gradeForm.date,
        trimester: gradeForm.trimester,
      });

      alert('Note ajoutée avec succès!');
      setShowGradeModal(false);
      setGradeForm({
        student_id: '',
        title: '',
        grade_value: '',
        coefficient: '1',
        grade_type: 'test',
        date: format(new Date(), 'yyyy-MM-dd'),
        trimester: 1,
      });
    } catch (error) {
      console.error('Error adding grade:', error);
      alert('Erreur lors de l\'ajout de la note');
    }
  };

  const handleSaveAttendance = async () => {
    if (!selectedClass || !activeYear) return;

    try {
      const attendanceRecords = Object.entries(attendanceData).map(([studentId, status]) => ({
        student_id: studentId,
        class_id: selectedClass.id,
        subject_id: selectedClass.subject.id,
        teacher_id: user!.id,
        school_year_id: activeYear.id,
        date: attendanceDate,
        period: 'morning',
        status: status,
      }));

      await supabase.from('attendances').insert(attendanceRecords);

      alert('Présences enregistrées avec succès!');
      setShowAttendanceModal(false);
      setAttendanceData({});
    } catch (error) {
      console.error('Error saving attendance:', error);
      alert('Erreur lors de l\'enregistrement des présences');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || assignmentForm.class_ids.length === 0 || !activeYear) return;

    try {
      const { data: newAssignment } = await supabase
        .from('assignments')
        .insert({
          teacher_id: user!.id,
          subject_id: selectedClass.subject.id,
          school_year_id: activeYear.id,
          title: assignmentForm.title,
          description: assignmentForm.description,
          due_date: assignmentForm.due_date,
          max_points: parseInt(assignmentForm.max_points),
        })
        .select()
        .single();

      if (newAssignment) {
        const classLinks = assignmentForm.class_ids.map(class_id => ({
          assignment_id: newAssignment.id,
          class_id: class_id,
        }));
        await supabase.from('assignment_classes').insert(classLinks);
      }

      alert('Devoir créé avec succès!');
      setShowAssignmentModal(false);
      setAssignmentForm({
        title: '',
        description: '',
        due_date: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
        max_points: '20',
        class_ids: [],
      });
      loadDashboardData();
    } catch (error) {
      console.error('Error creating assignment:', error);
      alert('Erreur lors de la création du devoir');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl text-slate-600">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <h1 className="text-4xl font-bold mb-2">
          {t('teacher.title')}
        </h1>
        <p className="text-xl opacity-90">
          {t('dashboard.welcome')} {user?.first_name} {user?.last_name}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-500 text-sm uppercase font-bold">{t('dashboard.myClasses')}</p>
            <Users className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex items-baseline">
            <p className="text-4xl font-bold text-blue-600">{stats.classesCount}</p>
          </div>
          <p className="text-slate-400 text-sm mt-2">{t('teacher.classes_assigned')}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-500 text-sm uppercase font-bold">{t('dashboard.students')}</p>
            <Users className="w-6 h-6 text-green-600" />
          </div>
          <div className="flex items-baseline">
            <p className="text-4xl font-bold text-green-600">{stats.studentsCount}</p>
          </div>
          <p className="text-slate-400 text-sm mt-2">{t('teacher.students_total')}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-500 text-sm uppercase font-bold">{t('teacher.grades_to_enter')}</p>
            <ClipboardList className="w-6 h-6 text-orange-600" />
          </div>
          <div className="flex items-baseline">
            <p className="text-4xl font-bold text-orange-600">{stats.pendingGrades}</p>
          </div>
          <p className="text-slate-400 text-sm mt-2">{t('common.pending')}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-500 text-sm uppercase font-bold">{t('nav.assignments')}</p>
            <FileText className="w-6 h-6 text-purple-600" />
          </div>
          <div className="flex items-baseline">
            <p className="text-4xl font-bold text-purple-600">{stats.activeAssignments}</p>
          </div>
          <p className="text-slate-400 text-sm mt-2">{t('teacher.active_assignments')}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="flex space-x-1 p-2 border-b border-slate-100 overflow-x-auto">
          <button
            onClick={() => setActiveView('overview')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeView === 'overview' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t('teacher.nav.overview')}
          </button>
          <button
            onClick={() => setActiveView('classes')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeView === 'classes' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t('dashboard.myClasses')}
          </button>
          <button
            onClick={() => setActiveView('grades')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeView === 'grades' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t('teacher.enter_grades')}
          </button>
          <button
            onClick={() => setActiveView('attendance')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeView === 'attendance' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t('teacher.attendance')}
          </button>
          <button
            onClick={() => setActiveView('assignments')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeView === 'assignments' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t('nav.assignments')}
          </button>
        </div>

        <div className="p-8">
          {activeView === 'overview' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-4">{t('teacher.quick_actions')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button
                    onClick={() => {
                      setActiveView('grades');
                      if (classes.length > 0) {
                        setSelectedClass(classes[0]);
                        setShowGradeModal(true);
                      }
                    }}
                    className="flex items-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl hover:shadow-md transition-all border border-blue-200"
                  >
                    <ClipboardList className="w-10 h-10 text-blue-600 mr-4" />
                    <div className="text-left">
                      <div className="font-bold text-slate-900 text-lg">{t('teacher.enter_grade')}</div>
                      <div className="text-sm text-slate-600">{t('teacher.add_new_grade')}</div>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      setActiveView('attendance');
                      if (classes.length > 0) {
                        setSelectedClass(classes[0]);
                        setShowAttendanceModal(true);
                      }
                    }}
                    className="flex items-center p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-xl hover:shadow-md transition-all border border-green-200"
                  >
                    <Calendar className="w-10 h-10 text-green-600 mr-4" />
                    <div className="text-left">
                      <div className="font-bold text-slate-900 text-lg">{t('teacher.take_attendance')}</div>
                      <div className="text-sm text-slate-600">{t('teacher.daily_attendance')}</div>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      setActiveView('assignments');
                      if (classes.length > 0) {
                        setSelectedClass(classes[0]);
                        setShowAssignmentModal(true);
                      }
                    }}
                    className="flex items-center p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl hover:shadow-md transition-all border border-purple-200"
                  >
                    <FileText className="w-10 h-10 text-purple-600 mr-4" />
                    <div className="text-left">
                      <div className="font-bold text-slate-900 text-lg">{t('teacher.create_assignment')}</div>
                      <div className="text-sm text-slate-600">{t('teacher.new_assignment')}</div>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-4">{t('dashboard.myClasses')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {classes.map((cls) => (
                    <div key={cls.id} className="border-l-4 rounded-xl p-6 bg-white border border-slate-100 hover:shadow-md transition-shadow" style={{ borderLeftColor: cls.subject.color }}>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex-1">
                          <h4 className="font-bold text-slate-900 text-lg">{cls.name}</h4>
                          <p className="text-sm text-slate-600">{cls.subject.name}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-3xl font-bold text-blue-600">{cls.students.length}</div>
                          <div className="text-xs text-slate-500">{t('common.students')}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedClass(cls);
                          setActiveView('classes');
                        }}
                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-bold"
                      >
                        {t('dashboard.view_details')}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeView === 'classes' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-slate-800">{t('dashboard.myClasses')}</h3>
              </div>

              {!selectedClass ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {classes.map((cls) => (
                    <button
                      key={cls.id}
                      onClick={() => setSelectedClass(cls)}
                      className="text-left border-l-4 rounded-xl p-6 bg-white border border-slate-100 hover:shadow-md transition-all"
                      style={{ borderLeftColor: cls.subject.color }}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex-1">
                          <h4 className="font-bold text-xl text-slate-900">{cls.name}</h4>
                          <p className="text-slate-600">{cls.subject.name}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-4xl font-bold text-blue-600">{cls.students.length}</div>
                          <div className="text-sm text-slate-500">{t('common.students')}</div>
                        </div>
                      </div>
                      <div className="flex items-center text-blue-600 font-semibold">
                        {t('teacher.view_students')}
                        <Users className="w-4 h-4 ml-2" />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div>
                  <button
                    onClick={() => setSelectedClass(null)}
                    className="mb-4 text-blue-600 hover:text-blue-700 font-semibold"
                  >
                    ← {t('teacher.back_to_classes')}
                  </button>
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-8 mb-6 border border-blue-200">
                    <h4 className="font-bold text-3xl text-slate-900 mb-2">{selectedClass.name}</h4>
                    <p className="text-slate-700 text-lg">{selectedClass.subject.name} • {selectedClass.students.length} {t('common.students')}</p>
                  </div>

                  <div className="bg-white border border-slate-100 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                              Nom
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                              Prénom
                            </th>
                            <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedClass.students.map((student) => (
                            <tr key={student.id} className="hover:bg-slate-50 transition-colors">
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-900">
                                {student.user.last_name}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                                {student.user.first_name}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                <button
                                  onClick={() => {
                                    setGradeForm({ ...gradeForm, student_id: student.id });
                                    setShowGradeModal(true);
                                  }}
                                  className="text-blue-600 hover:text-blue-800 font-bold"
                                >
                                  {t('teacher.add_grade')}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeView === 'grades' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-slate-800">Saisir des notes</h3>
                <button
                  onClick={() => {
                    if (classes.length > 0 && !selectedClass) {
                      setSelectedClass(classes[0]);
                    }
                    setShowGradeModal(true);
                  }}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-bold"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Nouvelle note
                </button>
              </div>

              {classes.length === 0 ? (
                <p className="text-center text-slate-500 py-12">{t('teacher.no_classes_assigned')}</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {classes.map((cls) => (
                    <div key={cls.id} className="border-l-4 rounded-xl p-6 bg-white border border-slate-100" style={{ borderLeftColor: cls.subject.color }}>
                      <h4 className="font-bold text-slate-900 mb-2 text-lg">{cls.name}</h4>
                      <p className="text-sm text-slate-600 mb-4">{cls.subject.name}</p>
                      <button
                        onClick={() => {
                          setSelectedClass(cls);
                          setShowGradeModal(true);
                        }}
                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-bold"
                      >
                        {t('teacher.add_grades')}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeView === 'attendance' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-slate-800">{t('dashboard.take_presence')}</h3>
                <button
                  onClick={() => {
                    if (classes.length > 0 && !selectedClass) {
                      setSelectedClass(classes[0]);
                    }
                    setShowAttendanceModal(true);
                  }}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-bold"
                >
                  <Calendar className="w-5 h-5 mr-2" />
                  {t('dashboard.take_attendance')}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {classes.map((cls) => (
                  <div key={cls.id} className="border-l-4 rounded-xl p-6 bg-white border border-slate-100" style={{ borderLeftColor: cls.subject.color }}>
                    <h4 className="font-bold text-slate-900 mb-2 text-lg">{cls.name}</h4>
                    <p className="text-sm text-slate-600 mb-4">{cls.subject.name} • {cls.students.length} {t('common.students')}</p>
                    <button
                      onClick={() => {
                        setSelectedClass(cls);
                        setShowAttendanceModal(true);
                      }}
                      className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-bold"
                    >
                      {t('dashboard.take_presence')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeView === 'assignments' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-slate-800">{t('dashboard.homework_management')}</h3>
                <button
                  onClick={() => {
                    if (classes.length > 0 && !selectedClass) {
                      setSelectedClass(classes[0]);
                    }
                    setShowAssignmentModal(true);
                  }}
                  className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-bold"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  {t('teacher.create_assignment')}
                </button>
              </div>

              {assignments.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500">Aucun devoir créé</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {assignments.map((assignment) => (
                    <div key={assignment.id} className="border-l-4 rounded-xl p-6 bg-white border border-slate-100" style={{ borderLeftColor: assignment.subject.color }}>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="px-3 py-1 rounded-full text-sm font-bold text-white" style={{ backgroundColor: assignment.subject.color }}>
                              {assignment.subject.name}
                            </span>
                            <span className="text-sm text-slate-500">
                              {assignment.classes.map(c => c.class.name).join(', ')}
                            </span>
                          </div>
                          <h4 className="font-bold text-slate-900 text-lg mb-2">{assignment.title}</h4>
                          <p className="text-slate-600 text-sm mb-3">{assignment.description}</p>
                          <div className="flex items-center space-x-4 text-sm">
                            <span className="text-slate-600">
                              À rendre: {format(new Date(assignment.due_date), 'dd MMM yyyy', { locale: fr })}
                            </span>
                            <span className="text-blue-600 font-semibold">
                              {assignment.submissions_count} soumission(s)
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showGradeModal && selectedClass && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-slate-900">{t('teacher.add_grade_title')}</h3>
                <button onClick={() => setShowGradeModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleAddGrade} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">{t('attendance.student')}</label>
                  <select
                    value={gradeForm.student_id}
                    onChange={(e) => setGradeForm({ ...gradeForm, student_id: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">{t('teacher.select_student')}</option>
                    {selectedClass.students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.user.first_name} {student.user.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">{t('grades.exam_title')}</label>
                  <input
                    type="text"
                    value={gradeForm.title}
                    onChange={(e) => setGradeForm({ ...gradeForm, title: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: Contrôle 1"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Note (/20)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="20"
                      value={gradeForm.grade_value}
                      onChange={(e) => setGradeForm({ ...gradeForm, grade_value: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Coefficient</label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={gradeForm.coefficient}
                      onChange={(e) => setGradeForm({ ...gradeForm, coefficient: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Type</label>
                  <select
                    value={gradeForm.grade_type}
                    onChange={(e) => setGradeForm({ ...gradeForm, grade_type: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="test">Contrôle</option>
                    <option value="exam">Examen</option>
                    <option value="practical">TP</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Date</label>
                  <input
                    type="date"
                    value={gradeForm.date}
                    onChange={(e) => setGradeForm({ ...gradeForm, date: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Trimestre</label>
                  <select
                    value={gradeForm.trimester}
                    onChange={(e) => setGradeForm({ ...gradeForm, trimester: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="1">Trimestre 1</option>
                    <option value="2">Trimestre 2</option>
                    <option value="3">Trimestre 3</option>
                  </select>
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowGradeModal(false)}
                    className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-bold"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center font-bold"
                  >
                    <Save className="w-5 h-5 mr-2" />
                    Enregistrer
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showAttendanceModal && selectedClass && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-slate-900">{t('dashboard.take_presence')}</h3>
                <button onClick={() => setShowAttendanceModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-bold text-slate-700 mb-2">Date</label>
                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div className="mb-6">
                <p className="text-sm text-slate-600 mb-3">
                  {t('classes.class')}: <span className="font-bold">{selectedClass.name}</span> • {selectedClass.students.length} {t('common.students')}
                </p>
              </div>

              <div className="space-y-2 mb-6">
                {selectedClass.students.map((student) => (
                  <div key={student.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                    <span className="font-semibold text-slate-900">
                      {student.user.first_name} {student.user.last_name}
                    </span>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => setAttendanceData({ ...attendanceData, [student.id]: 'present' })}
                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                          attendanceData[student.id] === 'present'
                            ? 'bg-green-600 text-white'
                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                      >
                        Présent
                      </button>
                      <button
                        onClick={() => setAttendanceData({ ...attendanceData, [student.id]: 'absent' })}
                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                          attendanceData[student.id] === 'absent'
                            ? 'bg-red-600 text-white'
                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                      >
                        Absent
                      </button>
                      <button
                        onClick={() => setAttendanceData({ ...attendanceData, [student.id]: 'late' })}
                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                          attendanceData[student.id] === 'late'
                            ? 'bg-orange-600 text-white'
                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                      >
                        Retard
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setShowAttendanceModal(false)}
                  className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-bold"
                >
                  Annuler
                </button>
                <button
                  onClick={handleSaveAttendance}
                  className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center font-bold"
                >
                  <Check className="w-5 h-5 mr-2" />
                  Enregistrer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAssignmentModal && selectedClass && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-slate-900">{t('teacher.create_assignment_title')}</h3>
                <button onClick={() => setShowAssignmentModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleCreateAssignment} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">{t('common.title')}</label>
                  <input
                    type="text"
                    value={assignmentForm.title}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: Exercices sur les fonctions"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">{t('common.description')}</label>
                  <textarea
                    value={assignmentForm.description}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, description: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    placeholder="Détails du devoir..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">{t('teacher.affected_classes')}</label>
                  <div className="space-y-2">
                    {classes.map((cls) => (
                      <label key={cls.id} className="flex items-center p-3 bg-slate-50 rounded-lg hover:bg-slate-100 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={assignmentForm.class_ids.includes(cls.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setAssignmentForm({
                                ...assignmentForm,
                                class_ids: [...assignmentForm.class_ids, cls.id],
                              });
                            } else {
                              setAssignmentForm({
                                ...assignmentForm,
                                class_ids: assignmentForm.class_ids.filter((id) => id !== cls.id),
                              });
                            }
                          }}
                          className="mr-3 w-4 h-4"
                        />
                        <span className="text-sm font-semibold text-slate-700">{cls.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Date limite</label>
                    <input
                      type="date"
                      value={assignmentForm.due_date}
                      onChange={(e) => setAssignmentForm({ ...assignmentForm, due_date: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Points</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={assignmentForm.max_points}
                      onChange={(e) => setAssignmentForm({ ...assignmentForm, max_points: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAssignmentModal(false)}
                    className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-bold"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center font-bold"
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    {t('common.create')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
