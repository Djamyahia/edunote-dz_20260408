import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Award, AlertCircle, FileText, BookOpen, TrendingUp, ChevronRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSchoolYear } from '../../contexts/SchoolYearContext';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Child {
  id: string;
  user: {
    id: string;
    first_name: string;
    last_name: string;
    first_name_ar: string;
    last_name_ar: string;
  };
  class: {
    name: string;
    level: string;
  } | null;
  stats: {
    average: number;
    absences: number;
    pendingAssignments: number;
  };
}

interface ChildDetails {
  grades: Array<{
    id: string;
    title: string;
    grade_value: number;
    coefficient: number;
    date: string;
    subject: { name: string; code: string; color: string };
  }>;
  absences: Array<{
    id: string;
    date: string;
    status: string;
    period: string;
    class: { name: string; level: string } | null;
  }>;
  assignments: Array<{
    id: string;
    title: string;
    description: string;
    due_date: string;
    subject: { name: string; color: string };
    submission: { id: string; submitted_at: string } | null;
  }>;
  reportCards: Array<{
    period: string;
    general_average: number;
    rank: number;
    total_students: number;
    comments: string;
    class_average?: number;
    min_average?: number;
    max_average?: number;
    grades: Array<{
      subject: { name: string; color: string };
      average: number;
      coefficient: number;
      teacher_comment: string;
    }>;
  }>;
}

export default function ParentDashboard() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [children, setChildren] = useState<Child[]>([]);
  const [selectedChild, setSelectedChild] = useState<string | null>(null);
  const [childDetails, setChildDetails] = useState<ChildDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [selectedTrimester, setSelectedTrimester] = useState<string>('1');
  const [activeTab, setActiveTab] = useState<'overview' | 'grades' | 'absences' | 'assignments' | 'bulletin'>('overview');

  const getLocalizedSubjectName = (subject: any): string => {
    if (i18n.language === 'ar' && subject.name_ar) {
      return subject.name_ar;
    }
    return subject.name;
  };

  useEffect(() => {
    if (yearLoading) return;

    loadChildren();
  }, [activeYear, yearLoading]);

  useEffect(() => {
    if (selectedChild) {
      loadChildDetails(selectedChild);
    }
  }, [selectedChild]);

  const loadChildren = async () => {
    if (!activeYear) {
      setLoading(false);
      return;
    }

    try {
      const { data: relations } = await supabase
        .from('parent_students')
        .select('student_id')
        .eq('parent_id', user!.id);

      if (!relations || relations.length === 0) {
        setLoading(false);
        return;
      }

      const studentIds = relations.map(r => r.student_id);

      // Get student data with their class enrollment for the active school year
      const { data: studentsData } = await supabase
        .from('students')
        .select(`
          *,
          user:users!students_id_fkey(*)
        `)
        .in('id', studentIds);

      // Get class enrollments for these students in the active school year
      const { data: enrollments } = await supabase
        .from('class_enrollments')
        .select('student_id, class:classes(name, level)')
        .in('student_id', studentIds)
        .eq('school_year_id', activeYear.id);

      // Create a map of student_id to class info
      const enrollmentMap = new Map(
        enrollments?.map(e => [e.student_id, e.class]) || []
      );

      // Merge student data with their class info
      const studentsWithClasses = (studentsData || []).map(student => ({
        ...student,
        class: enrollmentMap.get(student.id) || null
      }));

      const childrenWithStats = await Promise.all(
        studentsWithClasses.map(async (student) => {
          const [gradesRes, absencesRes, assignmentsRes] = await Promise.all([
            supabase
              .from('grades')
              .select('grade_value')
              .eq('student_id', student.id)
              .eq('school_year_id', activeYear.id),
            supabase
              .from('attendances')
              .select('id')
              .eq('student_id', student.id)
              .eq('school_year_id', activeYear.id)
              .eq('status', 'absent'),
            supabase
              .from('assignment_classes')
              .select(`
                assignment:assignments(
                  id,
                  due_date,
                  submissions:assignment_submissions(id, student_id)
                )
              `)
              .gte('assignment.due_date', new Date().toISOString())
          ]);

          const avgGrade = gradesRes.data && gradesRes.data.length > 0
            ? gradesRes.data.reduce((sum, g) => sum + g.grade_value, 0) / gradesRes.data.length
            : 0;

          const assignments = assignmentsRes.data?.map(ac => ac.assignment).filter(a => a !== null) || [];
          const pendingCount = assignments.filter(a =>
            !a.submissions?.some(s => s.student_id === student.id)
          ).length;

          return {
            ...student,
            stats: {
              average: avgGrade,
              absences: absencesRes.data?.length || 0,
              pendingAssignments: pendingCount,
            }
          };
        })
      );

      setChildren(childrenWithStats);
      if (childrenWithStats.length > 0) {
        setSelectedChild(childrenWithStats[0].id);
      }
    } catch (error) {
      console.error('Error loading children:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadChildDetails = async (childId: string) => {
    if (!activeYear) return;

    setDetailsLoading(true);
    try {
      const [gradesRes, absencesRes, assignmentsRes, reportCardRes] = await Promise.all([
        supabase
          .from('grades')
          .select('*, subject:subjects(*)')
          .eq('student_id', childId)
          .eq('school_year_id', activeYear.id)
          .order('date', { ascending: false })
          .limit(10),
        supabase
          .from('attendances')
          .select('*, class:classes(name, level)')
          .eq('student_id', childId)
          .eq('school_year_id', activeYear.id)
          .in('status', ['absent', 'late'])
          .order('date', { ascending: false })
          .limit(10),
        supabase
          .from('assignment_classes')
          .select(`
            assignment:assignments(
              id,
              title,
              description,
              due_date,
              subject:subjects(name, color),
              submissions:assignment_submissions(id, submitted_at, student_id)
            )
          `)
          .gte('assignment.due_date', new Date().toISOString()),
        supabase
          .from('report_cards')
          .select('id, general_average, rank, total_students, teacher_appreciation, period, class_id')
          .eq('student_id', childId)
          .eq('school_year_id', activeYear.id)
          .eq('published', true)
          .order('period', { ascending: false })
      ]);

      const assignments = assignmentsRes.data
        ?.map(ac => ac.assignment)
        .filter(a => a !== null)
        .map(a => ({
          ...a,
          submission: a.submissions?.find(s => s.student_id === childId) || null
        })) || [];

      const allReportCards = reportCardRes.data || [];
      const reportCardsWithDetails = await Promise.all(
        allReportCards.map(async (card: any) => {
          const trimester = parseInt(card.period.replace('T', ''));

          const { data: grades } = await supabase
            .from('grades')
            .select(`
              exam_name, grade_value, coefficient, date, subject_id,
              subject:subjects(name, color)
            `)
            .eq('student_id', childId)
            .eq('school_year_id', activeYear.id)
            .eq('trimester', trimester)
            .gt('grade_value', 0);

          const subjectMap: { [key: string]: any } = {};
          grades?.forEach((grade: any) => {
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

          const { data: classAverages } = await supabase
            .from('report_cards')
            .select('general_average')
            .eq('period', card.period)
            .eq('class_id', card.class_id)
            .eq('school_year_id', activeYear.id)
            .gt('general_average', 0);

          let class_average, min_average, max_average;
          if (classAverages && classAverages.length > 0) {
            const averages = classAverages.map((c: any) => c.general_average);
            class_average = averages.reduce((sum: number, val: number) => sum + val, 0) / averages.length;
            min_average = Math.min(...averages);
            max_average = Math.max(...averages);
          }

          return {
            period: card.period,
            general_average: card.general_average,
            rank: card.rank,
            total_students: card.total_students,
            comments: card.teacher_appreciation,
            grades: Object.values(subjectMap),
            class_average,
            min_average,
            max_average,
          };
        })
      );

      if (reportCardsWithDetails.length > 0) {
        setSelectedTrimester(reportCardsWithDetails[0].period.replace('T', ''));
      }

      setChildDetails({
        grades: gradesRes.data || [],
        absences: absencesRes.data || [],
        assignments,
        reportCards: reportCardsWithDetails,
      });
    } catch (error) {
      console.error('Error loading child details:', error);
    } finally {
      setDetailsLoading(false);
    }
  };

  const getGradeColor = (grade: number) => {
    if (grade >= 16) return 'text-green-600';
    if (grade >= 14) return 'text-blue-600';
    if (grade >= 10) return 'text-orange-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl text-slate-600">{t('common.loading')}</div>
      </div>
    );
  }

  if (children.length === 0) {
    return (
      <div className="text-center py-12">
        <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-slate-700 mb-2">{t('parentDashboard.no_children')}</h2>
        <p className="text-slate-500">{t('parentDashboard.contact_admin')}</p>
      </div>
    );
  }

  const currentChild = children.find(c => c.id === selectedChild);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <h1 className="text-4xl font-bold mb-2">
          {t('parentDashboard.title')}
        </h1>
        <p className="text-xl opacity-90">{t('parentDashboard.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {children.map((child) => (
          <button
            key={child.id}
            onClick={() => setSelectedChild(child.id)}
            className={`text-left p-6 rounded-xl transition-all ${
              selectedChild === child.id
                ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg scale-105'
                : 'bg-white border border-slate-100 hover:border-blue-300 hover:shadow-md'
            }`}
          >
            <div className="flex items-center mb-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center font-semibold text-lg mr-3 ${
                selectedChild === child.id ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'
              }`}>
                {child.user.first_name[0]}{child.user.last_name[0]}
              </div>
              <div className="flex-1">
                <h3 className={`font-bold text-lg ${selectedChild === child.id ? 'text-white' : 'text-slate-900'}`}>
                  {i18n.language === 'ar' && child.user.first_name_ar
                    ? `${child.user.first_name_ar} ${child.user.last_name_ar}`
                    : `${child.user.first_name} ${child.user.last_name}`}
                </h3>
                <p className={`text-sm ${selectedChild === child.id ? 'text-white/80' : 'text-slate-500'}`}>
                  {child.class?.name || t('common.no_class')}
                </p>
              </div>
              <ChevronRight className={`w-5 h-5 ${selectedChild === child.id ? 'text-white' : 'text-slate-400'}`} />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className={`text-2xl font-bold ${selectedChild === child.id ? 'text-white' : 'text-blue-600'}`}>
                  {child.stats.average.toFixed(1)}
                </div>
                <div className={`text-xs ${selectedChild === child.id ? 'text-white/70' : 'text-slate-500'}`}>
                  {t('parentDashboard.average')}
                </div>
              </div>
              <div>
                <div className={`text-2xl font-bold ${selectedChild === child.id ? 'text-white' : child.stats.absences > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {child.stats.absences}
                </div>
                <div className={`text-xs ${selectedChild === child.id ? 'text-white/70' : 'text-slate-500'}`}>
                  {t('parentDashboard.absences')}
                </div>
              </div>
              <div>
                <div className={`text-2xl font-bold ${selectedChild === child.id ? 'text-white' : 'text-orange-600'}`}>
                  {child.stats.pendingAssignments}
                </div>
                <div className={`text-xs ${selectedChild === child.id ? 'text-white/70' : 'text-slate-500'}`}>
                  {t('parentDashboard.assignments')}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {currentChild && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="flex space-x-1 p-2 border-b border-slate-100 overflow-x-auto">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeTab === 'overview' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t('parentDashboard.overview')}
            </button>
            <button
              onClick={() => setActiveTab('grades')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeTab === 'grades' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t('nav.grades')}
            </button>
            <button
              onClick={() => setActiveTab('absences')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeTab === 'absences' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t('nav.absences')}
            </button>
            <button
              onClick={() => setActiveTab('assignments')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeTab === 'assignments' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t('nav.assignments')}
            </button>
            <button
              onClick={() => setActiveTab('bulletin')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeTab === 'bulletin' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t('nav.reportCards')}
            </button>
          </div>

          <div className="p-8">
            {detailsLoading ? (
              <div className="text-center py-12">
                <div className="text-slate-600">{t('common.loading')}</div>
              </div>
            ) : childDetails ? (
              <>
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 text-center border border-blue-200">
                        <Award className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                        <div className={`text-3xl font-bold ${getGradeColor(currentChild.stats.average)}`}>
                          {currentChild.stats.average.toFixed(2)}
                        </div>
                        <div className="text-sm text-slate-600 mt-1">{t('dashboard.averageGrade')}</div>
                      </div>
                      <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6 text-center border border-red-200">
                        <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-2" />
                        <div className="text-3xl font-bold text-red-600">
                          {currentChild.stats.absences}
                        </div>
                        <div className="text-sm text-slate-600 mt-1">{t('dashboard.absences')}</div>
                      </div>
                      <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6 text-center border border-orange-200">
                        <FileText className="w-8 h-8 text-orange-600 mx-auto mb-2" />
                        <div className="text-3xl font-bold text-orange-600">
                          {currentChild.stats.pendingAssignments}
                        </div>
                        <div className="text-sm text-slate-600 mt-1">{t('dashboard.assignments')}</div>
                      </div>
                    </div>

                    {childDetails.grades.length > 0 && (
                      <div>
                        <h4 className="font-bold text-slate-900 mb-3 flex items-center">
                          <TrendingUp className="w-5 h-5 mr-2 text-blue-600" />
                          {t('parentDashboard.latest_grades')}
                        </h4>
                        <div className="space-y-2">
                          {childDetails.grades.slice(0, 5).map((grade) => (
                            <div key={grade.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2">
                                  <span
                                    className="px-2 py-1 rounded text-xs font-medium text-white"
                                    style={{ backgroundColor: grade.subject.color }}
                                  >
                                    {grade.subject.code}
                                  </span>
                                  <span className="font-medium text-slate-900 text-sm">{grade.title}</span>
                                </div>
                                <div className="text-xs text-slate-500 mt-1">
                                  {format(new Date(grade.date), 'dd MMM yyyy', { locale: fr })}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className={`text-2xl font-bold ${getGradeColor(grade.grade_value)}`}>
                                  {grade.grade_value}
                                </div>
                                <div className="text-xs text-slate-500">coef. {grade.coefficient}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'grades' && (
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 mb-4">{t('parentDashboard.all_grades')}</h3>
                    {childDetails.grades.length === 0 ? (
                      <p className="text-center text-slate-500 py-12">{t('grades.no_grades')}</p>
                    ) : (
                      <div className="space-y-3">
                        {childDetails.grades.map((grade) => (
                          <div key={grade.id} className="border border-slate-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-2">
                                  <span
                                    className="px-3 py-1 rounded-full text-sm font-bold text-white"
                                    style={{ backgroundColor: grade.subject.color }}
                                  >
                                    {grade.subject.name}
                                  </span>
                                </div>
                                <h4 className="font-semibold text-slate-900">{grade.title}</h4>
                                <div className="text-sm text-slate-500 mt-1">
                                  {format(new Date(grade.date), 'dd MMMM yyyy', { locale: fr })} • Coef. {grade.coefficient}
                                </div>
                              </div>
                              <div className="text-right ml-4">
                                <div className={`text-4xl font-bold ${getGradeColor(grade.grade_value)}`}>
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

                {activeTab === 'absences' && (
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 mb-4">{t('parentDashboard.absences_and_tardies')}</h3>
                    {childDetails.absences.length === 0 ? (
                      <div className="text-center py-12">
                        <AlertCircle className="w-16 h-16 text-green-300 mx-auto mb-4" />
                        <p className="text-slate-500">{t('absences.no_absences')}</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {childDetails.absences.map((absence) => (
                          <div
                            key={absence.id}
                            className={`p-4 rounded-lg border-2 ${
                              absence.status === 'absent' ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="flex items-center space-x-2 mb-1">
                                  <span className={`px-2 py-1 rounded text-xs font-bold ${
                                    absence.status === 'absent' ? 'bg-red-200 text-red-800' : 'bg-orange-200 text-orange-800'
                                  }`}>
                                    {absence.status === 'absent' ? 'Absent' : 'Retard'}
                                  </span>
                                  <span className="text-sm font-semibold text-slate-700">
                                    {absence.class?.name || 'N/A'}
                                  </span>
                                </div>
                                <div className="text-sm text-slate-600">
                                  {format(new Date(absence.date), 'dd MMMM yyyy', { locale: fr })} • {absence.period}
                                </div>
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
                    <h3 className="text-lg font-bold text-slate-900 mb-4">{t('parentDashboard.assignments')}</h3>
                    {childDetails.assignments.length === 0 ? (
                      <p className="text-center text-slate-500 py-12">{t('assignments.no_assignments')}</p>
                    ) : (
                      <div className="space-y-3">
                        {childDetails.assignments.map((assignment) => (
                          <div key={assignment.id} className="border border-slate-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between space-y-2 md:space-y-0">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-2">
                                  <span
                                    className="px-3 py-1 rounded-full text-sm font-bold text-white"
                                    style={{ backgroundColor: assignment.subject.color }}
                                  >
                                    {getLocalizedSubjectName(assignment.subject)}
                                  </span>
                                  {assignment.submission ? (
                                    <span className="px-2 py-1 rounded text-xs font-bold bg-green-100 text-green-800">
                                      Rendu
                                    </span>
                                  ) : (
                                    <span className="px-2 py-1 rounded text-xs font-bold bg-orange-100 text-orange-800">
                                      À rendre
                                    </span>
                                  )}
                                </div>
                                <h4 className="font-bold text-slate-900">{assignment.title}</h4>
                                <p className="text-sm text-slate-600 mt-1">{assignment.description}</p>
                              </div>
                              <div className="md:text-right">
                                <div className={`text-sm font-semibold ${assignment.submission ? 'text-green-600' : 'text-orange-600'}`}>
                                  {format(new Date(assignment.due_date), 'dd MMM yyyy', { locale: fr })}
                                </div>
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
                      <h3 className="text-lg font-bold text-slate-900">{t('parentDashboard.bulletin')}</h3>
                      {childDetails.reportCards.length > 0 && (
                        <select
                          value={selectedTrimester}
                          onChange={(e) => setSelectedTrimester(e.target.value)}
                          className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          {childDetails.reportCards.map((rc) => (
                            <option key={rc.period} value={rc.period.replace('T', '')}>
                              Trimestre {rc.period.replace('T', '')}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    {childDetails.reportCards.length === 0 ? (
                      <div className="text-center py-12">
                        <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-500">{t('reportCards.not_available')}</p>
                      </div>
                    ) : (() => {
                      const reportCard = childDetails.reportCards.find(rc => rc.period === `T${selectedTrimester}`);
                      if (!reportCard) return null;

                      return (
                        <div className="space-y-6">
                          <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-8">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                              <div className="text-center">
                                <div className="text-sm text-slate-600 mb-2 font-bold uppercase">{t('dashboard.averageGrade')}</div>
                                <div className={`text-5xl font-bold ${getGradeColor(reportCard.general_average)}`}>
                                  {reportCard.general_average.toFixed(2)}
                                </div>
                                <div className="text-sm text-slate-500 mt-1">/20</div>
                              </div>
                              <div className="text-center">
                                <div className="text-sm text-slate-600 mb-2 font-bold uppercase">{t('dashboard.rank')}</div>
                                <div className="text-5xl font-bold text-blue-600">
                                  {reportCard.rank}
                                </div>
                                <div className="text-sm text-slate-500 mt-1">
                                  {t('dashboard.out_of_students')} {reportCard.total_students} {t('common.students')}
                                </div>
                              </div>
                              <div className="text-center">
                                <div className="text-sm text-slate-600 mb-2 font-bold uppercase">{t('dashboard.period')}</div>
                                <div className="text-2xl font-bold text-slate-900">
                                  Trimestre {reportCard.period.replace('T', '')}
                                </div>
                                <div className="text-sm text-slate-500 mt-1">2024-2025</div>
                              </div>
                            </div>
                          </div>

                          {(reportCard.class_average || reportCard.min_average || reportCard.max_average) && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              {reportCard.class_average && (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                                  <div className="text-sm text-slate-600 mb-1">{t('dashboard.class_average')}</div>
                                  <div className="text-2xl font-bold text-blue-600">{reportCard.class_average.toFixed(2)}</div>
                                </div>
                              )}
                              {reportCard.min_average && (
                                <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                                  <div className="text-sm text-slate-600 mb-1">{t('dashboard.min_grade')}</div>
                                  <div className="text-2xl font-bold text-red-600">{reportCard.min_average.toFixed(2)}</div>
                                </div>
                              )}
                              {reportCard.max_average && (
                                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                                  <div className="text-sm text-slate-600 mb-1">{t('dashboard.max_grade')}</div>
                                  <div className="text-2xl font-bold text-green-600">{reportCard.max_average.toFixed(2)}</div>
                                </div>
                              )}
                            </div>
                          )}

                          {reportCard.comments && (
                            <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-lg">
                              <h4 className="font-semibold text-amber-900 mb-2">{t('dashboard.general_appreciation')}</h4>
                              <p className="text-amber-800">{reportCard.comments}</p>
                            </div>
                          )}

                          <div>
                            <h4 className="font-bold text-slate-900 mb-4">{t('dashboard.details_by_subject')}</h4>
                            <div className="space-y-3">
                              {reportCard.grades.map((grade: any, index: number) => (
                                <div key={index} className="border border-slate-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                                  <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center space-x-3">
                                      <div
                                        className="w-3 h-3 rounded-full"
                                        style={{ backgroundColor: grade.subject.color }}
                                      />
                                      <span className="font-semibold text-slate-900">{getLocalizedSubjectName(grade.subject)}</span>
                                      <span className="text-sm text-slate-500">coef. {grade.coefficient}</span>
                                    </div>
                                    <div className={`text-2xl font-bold ${getGradeColor(grade.average)}`}>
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
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
