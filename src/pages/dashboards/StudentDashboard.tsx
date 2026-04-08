import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Award, AlertCircle, FileText, Calendar, BookOpen, TrendingUp, Clock, CheckCircle, BarChart3 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSchoolYear } from '../../contexts/SchoolYearContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Grade {
  id: string;
  title: string;
  grade_value: number;
  coefficient: number;
  grade_type: string;
  date: string;
  subject: {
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
  subject: {
    name: string;
    code: string;
    color: string;
  };
  submission: {
    id: string;
    status: string;
    submitted_at: string;
  } | null;
}

interface ReportCard {
  period: string;
  general_average: number;
  rank: number;
  total_students: number;
  comments: string;
  grades: Array<{
    subject: { name: string; color: string };
    average: number;
    coefficient: number;
    teacher_comment: string;
  }>;
}

interface UpcomingClass {
  id: string;
  subject: {
    name: string;
    color: string;
  };
  teacher: {
    first_name: string;
    last_name: string;
  };
  start_time: string;
  end_time: string;
  room?: string;
}

export default function StudentDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const { getLocalizedSubjectName } = useLanguage();
  const [stats, setStats] = useState({
    average: 0,
    absences: 0,
    pendingAssignments: 0,
    classRank: 0,
  });
  const [grades, setGrades] = useState<Grade[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [reportCards, setReportCards] = useState<ReportCard[]>([]);
  const [selectedTrimester, setSelectedTrimester] = useState<string>('1');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'grades' | 'assignments' | 'bulletin'>('overview');
  const [className, setClassName] = useState<string>('');
  const [upcomingClasses, setUpcomingClasses] = useState<UpcomingClass[]>([]);

  useEffect(() => {
    if (yearLoading) return;

    loadDashboardData();
  }, [activeYear, yearLoading]);

  const loadDashboardData = async () => {
    if (!activeYear) return;

    try {
      const studentRes = await supabase
        .from('students')
        .select('class_id, class:classes(name)')
        .eq('id', user!.id)
        .maybeSingle();

      const classId = studentRes.data?.class_id;

      const [gradesRes, absencesRes, assignmentsRes, reportCardRes, schedulesRes] = await Promise.all([
        supabase
          .from('grades')
          .select('*, subject:subjects(*)')
          .eq('student_id', user!.id)
          .eq('school_year_id', activeYear.id)
          .order('date', { ascending: false }),
        supabase
          .from('attendances')
          .select('id')
          .eq('student_id', user!.id)
          .eq('school_year_id', activeYear.id)
          .eq('status', 'absent'),
        classId
          ? supabase
              .from('assignment_classes')
              .select(`
                assignment:assignments!inner(
                  id,
                  title,
                  description,
                  due_date,
                  max_points,
                  school_year_id,
                  subject:subjects(name, code, color),
                  submissions:assignment_submissions(id, status, submitted_at, student_id)
                )
              `)
              .eq('class_id', classId)
              .eq('assignment.school_year_id', activeYear.id)
              .gte('assignment.due_date', new Date().toISOString())
          : Promise.resolve({ data: [] }),
        supabase
          .from('report_cards')
          .select('id, general_average, rank, total_students, teacher_appreciation, period, class_id')
          .eq('student_id', user!.id)
          .eq('school_year_id', activeYear.id)
          .eq('published', true)
          .order('period', { ascending: false }),
        classId
          ? supabase
              .from('schedules')
              .select(`
                id,
                start_time,
                end_time,
                room,
                day_of_week,
                subject:subjects(name, color),
                teacher:users!schedules_teacher_id_fkey(first_name, last_name)
              `)
              .eq('class_id', classId)
              .eq('school_year_id', activeYear.id)
              .eq('day_of_week', new Date().getDay())
              .order('start_time', { ascending: true })
          : Promise.resolve({ data: [] })
      ]);

      if (studentRes.data?.class) {
        setClassName(studentRes.data.class.name);
      }

      const allGrades = gradesRes.data || [];
      const avgGrade = allGrades.length > 0
        ? allGrades.reduce((sum, g) => sum + g.grade_value, 0) / allGrades.length
        : 0;

      const myAssignments = assignmentsRes.data
        ?.map(ac => ac.assignment)
        .filter(a => a !== null)
        .map(a => ({
          ...a,
          submission: a.submissions?.find(s => s.student_id === user!.id) || null
        })) || [];

      const pendingCount = myAssignments.filter(a => !a.submission).length;

      const allReportCards = reportCardRes.data || [];
      const reportCardsWithDetails = await Promise.all(
        allReportCards.map(async (card: any) => {
          const trimester = parseInt(card.period.replace('T', ''));

          const { data: bulletinGrades } = await supabase
            .from('grades')
            .select(`
              exam_name, grade_value, coefficient, date, subject_id,
              subject:subjects(name, color)
            `)
            .eq('student_id', user!.id)
            .eq('school_year_id', activeYear.id)
            .eq('trimester', trimester)
            .gt('grade_value', 0);

          const subjectMap: { [key: string]: any } = {};

          bulletinGrades?.forEach((grade: any) => {
            const subjectName = getLocalizedSubjectName(grade.subject);
            if (!subjectMap[subjectName]) {
              subjectMap[subjectName] = {
                subject: { name: subjectName, color: grade.subject.color },
                exams: [],
                average: 0,
                coefficient: 1,
                teacher_comment: '',
              };
            }
            subjectMap[subjectName].exams.push({
              exam_name: grade.exam_name,
              grade_value: grade.grade_value,
              coefficient: grade.coefficient,
            });
          });

          Object.values(subjectMap).forEach((subject: any) => {
            const totalCoeff = subject.exams.reduce((sum: number, e: any) => sum + e.coefficient, 0);
            const weighted = subject.exams.reduce(
              (sum: number, e: any) => sum + (e.grade_value * e.coefficient) / 100,
              0
            );
            subject.average = totalCoeff > 0 ? (weighted / totalCoeff) * 100 : 0;
          });

          return {
            period: card.period,
            general_average: card.general_average,
            rank: card.rank,
            total_students: card.total_students,
            comments: card.teacher_appreciation,
            grades: Object.values(subjectMap),
          };
        })
      );

      const todayClasses = schedulesRes.data?.map(s => ({
        id: s.id,
        subject: s.subject,
        teacher: s.teacher,
        start_time: s.start_time,
        end_time: s.end_time,
        room: s.room
      })) || [];

      setGrades(allGrades);
      setAssignments(myAssignments);
      setReportCards(reportCardsWithDetails);
      setUpcomingClasses(todayClasses);
      if (reportCardsWithDetails.length > 0) {
        setSelectedTrimester(reportCardsWithDetails[0].period.replace('T', ''));
      }
      setStats({
        average: avgGrade,
        absences: absencesRes.data?.length || 0,
        pendingAssignments: pendingCount,
        classRank: reportCardsWithDetails[0]?.rank || 0,
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getGradeColor = (grade: number) => {
    if (grade >= 16) return 'text-green-600';
    if (grade >= 14) return 'text-blue-600';
    if (grade >= 10) return 'text-orange-600';
    return 'text-red-500';
  };

  const getChartData = () => {
    const subjectMap: { [key: string]: { name: string; total: number; count: number } } = {};

    grades.forEach(grade => {
      const subjectName = grade.subject.code;
      if (!subjectMap[subjectName]) {
        subjectMap[subjectName] = { name: subjectName, total: 0, count: 0 };
      }
      subjectMap[subjectName].total += grade.grade_value;
      subjectMap[subjectName].count += 1;
    });

    return Object.values(subjectMap).map(subject => ({
      subject: getLocalizedSubjectName(subject),
      moyenne: parseFloat((subject.total / subject.count).toFixed(2))
    }));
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
          {t('studentDashboard.welcome')}, {user?.first_name} !
        </h1>
        <p className="text-xl opacity-90">{className || t('common.student')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-500 text-sm uppercase font-bold">{t('dashboard.averageGrade')}</p>
            <Award className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex items-baseline">
            <p className={`text-4xl font-bold ${stats.average >= 10 ? 'text-green-600' : 'text-red-500'}`}>
              {stats.average.toFixed(2)}
            </p>
            <span className="text-slate-400 text-xl ml-1">/20</span>
          </div>
          <p className="text-slate-400 text-sm mt-2">{t('dashboard.trimester')} 1</p>
        </div>

        {stats.classRank > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-slate-500 text-sm uppercase font-bold">{t('dashboard.rank')}</p>
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
            <div className="flex items-baseline">
              <p className="text-4xl font-bold text-blue-600">{stats.classRank}</p>
              <span className="text-slate-400 text-sm ml-2">{t('dashboard.rank_suffix')}</span>
            </div>
            <p className="text-slate-400 text-sm mt-2">{t('dashboard.of_class')}</p>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-500 text-sm uppercase font-bold">{t('dashboard.absences')}</p>
            <AlertCircle className="w-6 h-6 text-red-500" />
          </div>
          <div className="flex items-baseline">
            <p className={`text-4xl font-bold ${stats.absences > 0 ? 'text-red-500' : 'text-green-600'}`}>
              {stats.absences}
            </p>
          </div>
          <p className="text-slate-400 text-sm mt-2">{t('dashboard.this_trimester')}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-500 text-sm uppercase font-bold">{t('dashboard.assignments')}</p>
            <FileText className="w-6 h-6 text-orange-600" />
          </div>
          <div className="flex items-baseline">
            <p className={`text-4xl font-bold ${stats.pendingAssignments > 0 ? 'text-orange-600' : 'text-green-600'}`}>
              {stats.pendingAssignments}
            </p>
          </div>
          <p className="text-slate-400 text-sm mt-2">{t('dashboard.assignments_pending')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
            <BarChart3 className="w-5 h-5 mr-2 text-blue-600" />
            {t('studentDashboard.grades_by_subject')}
          </h3>
          {grades.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={getChartData()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis domain={[0, 20]} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }}
                />
                <Bar dataKey="moyenne" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-slate-500 py-12">{t('grades.no_grades')}</p>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
            <Clock className="w-5 h-5 mr-2 text-blue-600" />
            {t('studentDashboard.upcoming_classes')}
          </h3>
          <div className="space-y-3">
            {upcomingClasses.length > 0 ? (
              upcomingClasses.map((classItem, idx) => (
                <div
                  key={classItem.id}
                  className={`p-4 rounded-lg ${idx === 0 ? 'bg-blue-50 border-l-4 border-blue-500' : 'bg-gray-50 border-l-4 border-gray-300'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className="px-2 py-1 rounded text-xs font-bold text-white"
                      style={{ backgroundColor: classItem.subject.color }}
                    >
                      {getLocalizedSubjectName(classItem.subject)}
                    </span>
                    <span className="text-xs font-bold text-slate-600">
                      {classItem.start_time} - {classItem.end_time}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm text-slate-900">
                      {classItem.teacher.first_name} {classItem.teacher.last_name}
                    </p>
                    {classItem.room && (
                      <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                        {classItem.room}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-slate-500 py-4">{t('schedule.no_classes_today')}</p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="flex space-x-1 p-2 border-b border-slate-100 overflow-x-auto">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t('studentDashboard.overview')}
          </button>
          <button
            onClick={() => setActiveTab('grades')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeTab === 'grades'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t('studentDashboard.my_grades')}
          </button>
          <button
            onClick={() => setActiveTab('assignments')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeTab === 'assignments'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t('nav.assignments')}
          </button>
          <button
            onClick={() => setActiveTab('bulletin')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeTab === 'bulletin'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t('nav.reportCards')}
          </button>
        </div>

        <div className="p-8">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                  <FileText className="w-5 h-5 mr-2 text-orange-600" />
                  {t('studentDashboard.assignments_to_submit')}
                </h3>
                {assignments.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">{t('assignments.no_assignments')}</p>
                ) : (
                  <div className="space-y-3">
                    {assignments.slice(0, 3).map((assignment) => (
                      <div key={assignment.id} className="border-l-4 border-orange-500 bg-orange-50 p-4 rounded-r-xl">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <span
                                className="px-2 py-1 rounded text-xs font-bold text-white"
                                style={{ backgroundColor: assignment.subject.color }}
                              >
                                {getLocalizedSubjectName(assignment.subject)}
                              </span>
                              {assignment.submission && (
                                <span className="px-2 py-1 rounded text-xs font-bold bg-green-100 text-green-800">
                                  <CheckCircle className="w-3 h-3 inline mr-1" />
                                  {t('assignments.submitted')}
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-slate-900">{assignment.title}</h4>
                            <p className="text-sm text-slate-600 mt-1">{assignment.description}</p>
                          </div>
                          <div className="text-right ml-4">
                            <div className="flex items-center text-sm text-orange-600 font-semibold">
                              <Clock className="w-4 h-4 mr-1" />
                              {format(new Date(assignment.due_date), 'dd/MM')}
                            </div>
                            <div className="text-xs text-slate-500 mt-1">/{assignment.max_points} pts</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
                  {t('studentDashboard.latest_grades')}
                </h3>
                {grades.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">{t('grades.no_grades')}</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {grades.slice(0, 6).map((grade) => (
                      <div key={grade.id} className="border-l-4 rounded-xl p-4 bg-white border border-slate-100 hover:shadow-md transition-shadow" style={{ borderLeftColor: grade.subject.color }}>
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <span
                                className="px-3 py-1 rounded-full text-xs font-bold text-white"
                                style={{ backgroundColor: grade.subject.color }}
                              >
                                {grade.subject.code}
                              </span>
                            </div>
                            <h4 className="font-semibold text-slate-900">{grade.title}</h4>
                            <div className="text-xs text-slate-500 mt-1">
                              {format(new Date(grade.date), 'dd MMM yyyy', { locale: fr })} • Coef. {grade.coefficient}
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <div className={`text-3xl font-bold ${getGradeColor(grade.grade_value)}`}>
                              {grade.grade_value}
                            </div>
                            <div className="text-xs text-slate-500">/20</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'grades' && (
            <div>
              <h3 className="text-lg font-bold text-slate-800 mb-4">{t('studentDashboard.all_grades')}</h3>
              {grades.length === 0 ? (
                <p className="text-slate-500 text-center py-12">{t('grades.no_grades')}</p>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {grades.map((grade) => (
                    <div key={grade.id} className="border-l-4 rounded-xl p-6 bg-white border border-slate-100 hover:shadow-md transition-shadow" style={{ borderLeftColor: grade.subject.color }}>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span
                              className="px-3 py-1 rounded-full text-sm font-bold text-white"
                              style={{ backgroundColor: grade.subject.color }}
                            >
                              {getLocalizedSubjectName(grade.subject)}
                            </span>
                            <span className="px-3 py-1 bg-slate-100 rounded-full text-xs font-semibold text-slate-700">
                              {grade.grade_type === 'test' ? t('grades.test') : grade.grade_type === 'exam' ? t('grades.exam') : t('grades.practical')}
                            </span>
                          </div>
                          <h4 className="font-bold text-slate-900 text-lg">{grade.title}</h4>
                          <div className="text-sm text-slate-500 mt-1">
                            {format(new Date(grade.date), 'dd MMMM yyyy', { locale: fr })} • {t('grades.coefficient')} {grade.coefficient}
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          <div className={`text-5xl font-bold ${getGradeColor(grade.grade_value)}`}>
                            {grade.grade_value}
                          </div>
                          <div className="text-sm text-slate-500">/20</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'assignments' && (
            <div>
              <h3 className="text-lg font-bold text-slate-800 mb-4">{t('studentDashboard.all_assignments')}</h3>
              {assignments.length === 0 ? (
                <p className="text-slate-500 text-center py-12">{t('assignments.no_assignments')}</p>
              ) : (
                <div className="space-y-4">
                  {assignments.map((assignment) => (
                    <div key={assignment.id} className="border border-slate-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                      <div className="flex flex-col md:flex-row md:items-start md:justify-between space-y-3 md:space-y-0">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span
                              className="px-3 py-1 rounded-full text-sm font-bold text-white"
                              style={{ backgroundColor: assignment.subject.color }}
                            >
                              {getLocalizedSubjectName(assignment.subject)}
                            </span>
                            {assignment.submission ? (
                              <span className="px-3 py-1 rounded-full text-sm font-bold bg-green-100 text-green-800 flex items-center">
                                <CheckCircle className="w-4 h-4 mr-1" />
                                {t('assignments.submitted_on')} {format(new Date(assignment.submission.submitted_at), 'dd/MM à HH:mm')}
                              </span>
                            ) : (
                              <span className="px-3 py-1 rounded-full text-sm font-bold bg-orange-100 text-orange-800">
                                {t('assignments.to_submit')}
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-slate-900 text-lg mb-2">{assignment.title}</h4>
                          <p className="text-slate-600">{assignment.description}</p>
                        </div>
                        <div className="md:text-right md:ml-6">
                          <div className={`text-lg font-bold ${assignment.submission ? 'text-green-600' : 'text-orange-600'} flex items-center md:justify-end`}>
                            <Clock className="w-5 h-5 mr-1" />
                            {format(new Date(assignment.due_date), 'dd MMMM yyyy', { locale: fr })}
                          </div>
                          <div className="text-sm text-slate-500 mt-1">{t('assignments.grade_on')} {assignment.max_points} {t('assignments.points')}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'bulletin' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-slate-800">{t('studentDashboard.my_report_card')}</h3>
                {reportCards.length > 0 && (
                  <select
                    value={selectedTrimester}
                    onChange={(e) => setSelectedTrimester(e.target.value)}
                    className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    {reportCards.map((rc) => (
                      <option key={rc.period} value={rc.period.replace('T', '')}>
                        {t('dashboard.trimester')} {rc.period.replace('T', '')}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {reportCards.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500">{t('reportCards.not_available')}</p>
                </div>
              ) : (() => {
                const reportCard = reportCards.find(rc => rc.period === `T${selectedTrimester}`);
                if (!reportCard) return null;

                return (
                  <div className="space-y-6">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200 rounded-2xl p-8">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="text-center">
                          <div className="text-sm text-slate-600 mb-2 uppercase font-bold">{t('dashboard.averageGrade')}</div>
                          <div className={`text-5xl font-bold ${getGradeColor(reportCard.general_average)}`}>
                            {reportCard.general_average.toFixed(2)}
                          </div>
                          <div className="text-sm text-slate-500 mt-1">/20</div>
                        </div>
                        <div className="text-center">
                          <div className="text-sm text-slate-600 mb-2 uppercase font-bold">{t('dashboard.rank')}</div>
                          <div className="text-5xl font-bold text-blue-600">
                            {reportCard.rank}
                          </div>
                          <div className="text-sm text-slate-500 mt-1">{t('reportCards.out_of')} {reportCard.total_students} {t('reportCards.students')}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-sm text-slate-600 mb-2 uppercase font-bold">{t('reportCards.period')}</div>
                          <div className="text-3xl font-bold text-slate-900">
                            {t('dashboard.trimester')} {reportCard.period.replace('T', '')}
                          </div>
                          <div className="text-sm text-slate-500 mt-1">2024-2025</div>
                        </div>
                      </div>
                    </div>

                    {reportCard.comments && (
                      <div className="bg-amber-50 border-l-4 border-amber-400 p-6 rounded-r-xl">
                        <h4 className="font-bold text-amber-900 mb-2">{t('reportCards.general_appreciation')}</h4>
                        <p className="text-amber-800">{reportCard.comments}</p>
                      </div>
                    )}

                    <div>
                      <h4 className="font-bold text-slate-800 mb-4 text-lg">{t('studentDashboard.subject_detail')}</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {reportCard.grades.map((grade: any, index: number) => (
                          <div key={index} className="border-l-4 rounded-xl p-6 bg-white border border-slate-100" style={{ borderLeftColor: grade.subject.color }}>
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-3">
                                <div
                                  className="w-4 h-4 rounded-full"
                                  style={{ backgroundColor: grade.subject.color }}
                                />
                                <span className="font-bold text-slate-900">{getLocalizedSubjectName(grade.subject)}</span>
                                <span className="text-sm text-slate-500">{t('grades.coef')} {grade.coefficient}</span>
                              </div>
                              <div className={`text-3xl font-bold ${getGradeColor(grade.average)}`}>
                                {grade.average.toFixed(2)}
                              </div>
                            </div>
                            {grade.teacher_comment && (
                              <p className="text-sm text-slate-600 italic mt-2">"{grade.teacher_comment}"</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
