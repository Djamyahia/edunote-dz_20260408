import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useParent } from '../contexts/ParentContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { FileText, Download, Calendar, TrendingUp, Award, Save, ChevronDown, ChevronUp, Send, Users, BarChart3 } from 'lucide-react';
import { generateBulletinPDF } from '../lib/bulletinPdfGenerator';

interface Class {
  id: string;
  name: string;
  level: string;
}

interface StudentGrade {
  student_id: string;
  student_name: string;
  subjects: SubjectGrade[];
  average: number;
  appreciation?: string;
  report_card_id?: string;
}

interface SubjectGrade {
  subject_id: string;
  subject_name: string;
  exams: ExamGrade[];
  average: number;
  appreciation?: string;
  coefficient?: number;
}

interface ExamGrade {
  exam_name: string;
  grade_value: number;
  coefficient: number;
  date: string;
  subject_name?: string;
  class_average?: number;
  min_grade?: number;
  max_grade?: number;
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

interface BulletinDetail {
  id: string;
  period: string;
  academic_year: string;
  general_average: number;
  rank: number;
  total_students: number;
  teacher_appreciation?: string;
  subjects: SubjectDetail[];
  student: {
    first_name: string;
    last_name: string;
    first_name_ar?: string;
    last_name_ar?: string;
  };
  class: {
    name: string;
    level: string;
    id?: string;
  };
  class_average?: number;
  min_average?: number;
  max_average?: number;
}

export default function ReportCards() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { selectedChild } = useParent();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedTrimester, setSelectedTrimester] = useState(1);
  const [loading, setLoading] = useState(true);
  const [studentGrades, setStudentGrades] = useState<StudentGrade[]>([]);
  const [appreciations, setAppreciations] = useState<{ [key: string]: string }>({});
  const [subjectAppreciations, setSubjectAppreciations] = useState<{ [key: string]: string }>({});
  const [bulletins, setBulletins] = useState<BulletinDetail[]>([]);
  const [expandedBulletin, setExpandedBulletin] = useState<string | null>(null);
  const [teacherSubjects, setTeacherSubjects] = useState<string[]>([]);
  const [selectedTrimesterFilter, setSelectedTrimesterFilter] = useState<string>('all');
  const [savedMessage, setSavedMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (activeYear) {
      if (user?.role === 'teacher') {
        loadTeacherClasses();
      } else {
        loadBulletins();
      }
    }
  }, [user?.role, selectedChild, activeYear]);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setSavedMessage({ type, text });
    setTimeout(() => setSavedMessage(null), 3000);
  };

  const loadTeacherClasses = async () => {
    if (!activeYear) {
      setClasses([]);
      setLoading(false);
      return;
    }

    try {
      const { data } = await supabase
        .from('teacher_assignments')
        .select(`
          class:classes!inner(id, name, level, school_year_id),
          subject_id
        `)
        .eq('teacher_id', user!.id)
        .eq('class.school_year_id', activeYear.id);

      const uniqueClasses = Array.from(
        new Map(data?.map((item: any) => [item.class.id, item.class])).values()
      ) as Class[];

      setClasses(uniqueClasses);
      if (uniqueClasses.length > 0) {
        const classId = uniqueClasses[0].id;
        setSelectedClassId(classId);

        const subjectIds = data
          ?.filter((item: any) => item.class.id === classId)
          .map((item: any) => item.subject_id) || [];
        setTeacherSubjects(subjectIds);

        loadClassBulletin(classId, selectedTrimester);
      }
    } catch (error) {
      console.error('Error loading classes:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadClassBulletin = async (classId: string, trimester: number) => {
    if (!activeYear) return;

    try {
      setLoading(true);

      const { data: enrollments, error: enrollmentError } = await supabase
        .from('class_enrollments')
        .select(`
          student_id,
          student:students!class_enrollments_student_id_fkey(
            id,
            user:users!students_id_fkey(first_name, last_name, first_name_ar, last_name_ar)
          )
        `)
        .eq('class_id', classId)
        .eq('school_year_id', activeYear.id);

      if (enrollmentError) {
        console.error('Error loading enrollments:', enrollmentError);
        return;
      }

      if (!enrollments || enrollments.length === 0) {
        setStudentGrades([]);
        return;
      }

      const { data: classSubjects } = await supabase
        .from('class_subjects')
        .select('subject_id, coefficient')
        .eq('class_id', classId);

      const subjectCoefficients = new Map(
        classSubjects?.map(cs => [cs.subject_id, cs.coefficient]) || []
      );

      const studentsData: StudentGrade[] = await Promise.all(
        enrollments.map(async (enrollment: any) => {
          const student = {
            id: enrollment.student_id,
            first_name: enrollment.student.user.first_name,
            last_name: enrollment.student.user.last_name,
            first_name_ar: enrollment.student.user.first_name_ar,
            last_name_ar: enrollment.student.user.last_name_ar,
          };

          const { data: grades } = await supabase
            .from('grades')
            .select(`
              exam_name, grade_value, coefficient, date, subject_id,
              subject:subjects(name, name_ar)
            `)
            .eq('student_id', student.id)
            .eq('class_id', classId)
            .eq('trimester', trimester)
            .gt('grade_value', 0);

          const subjectMap: { [key: string]: SubjectGrade } = {};
          const examStatsMap: { [key: string]: { grades: number[] } } = {};

          grades?.forEach((grade: any) => {
            const subjectId = grade.subject_id;
            const subjectName = i18n.language === 'ar' ? (grade.subject.name_ar || grade.subject.name) : grade.subject.name;
            const examKey = `${grade.exam_name}-${grade.subject_id}-${grade.date}`;

            if (!examStatsMap[examKey]) {
              examStatsMap[examKey] = { grades: [] };
            }

            if (!subjectMap[subjectId]) {
              subjectMap[subjectId] = {
                subject_id: subjectId,
                subject_name: subjectName,
                exams: [],
                average: 0,
              };
            }

            subjectMap[subjectId].exams.push({
              exam_name: grade.exam_name,
              grade_value: grade.grade_value,
              coefficient: grade.coefficient,
              date: grade.date,
            });
          });

          for (const grade of grades || []) {
            const examKey = `${grade.exam_name}-${grade.subject_id}-${grade.date}`;
            const { data: allGrades } = await supabase
              .from('grades')
              .select('grade_value')
              .eq('exam_name', grade.exam_name)
              .eq('subject_id', grade.subject_id)
              .eq('class_id', classId)
              .eq('trimester', trimester)
              .eq('date', grade.date)
              .gt('grade_value', 0);

            if (allGrades && allGrades.length > 0) {
              const gradeValues = allGrades.map(g => g.grade_value);
              const classAverage = gradeValues.reduce((sum, val) => sum + val, 0) / gradeValues.length;
              const minGrade = Math.min(...gradeValues);
              const maxGrade = Math.max(...gradeValues);

              examStatsMap[examKey] = {
                grades: gradeValues
              };

              Object.values(subjectMap).forEach(subject => {
                subject.exams.forEach(exam => {
                  if (exam.exam_name === grade.exam_name && exam.date === grade.date) {
                    exam.class_average = classAverage;
                    exam.min_grade = minGrade;
                    exam.max_grade = maxGrade;
                  }
                });
              });
            }
          }

          Object.values(subjectMap).forEach((subject) => {
            const totalCoeff = subject.exams.reduce((sum, e) => sum + e.coefficient, 0);
            const weighted = subject.exams.reduce(
              (sum, e) => sum + (e.grade_value * e.coefficient),
              0
            );
            subject.average = totalCoeff > 0 ? weighted / totalCoeff : 0;
            subject.coefficient = subjectCoefficients.get(subject.subject_id) || 1;
          });

          const subjects = Object.values(subjectMap);
          let generalAverage = 0;

          if (subjects.length > 0) {
            const totalSubjectCoeff = subjects.reduce((sum, s) => sum + (s.coefficient || 1), 0);
            const weightedSum = subjects.reduce((sum, s) => sum + (s.average * (s.coefficient || 1)), 0);
            generalAverage = totalSubjectCoeff > 0 ? weightedSum / totalSubjectCoeff : 0;
          }

          const { data: reportCard } = await supabase
            .from('report_cards')
            .select('id, teacher_appreciation')
            .eq('student_id', student.id)
            .eq('class_id', classId)
            .eq('school_year_id', activeYear.id)
            .eq('period', `T${trimester}`)
            .maybeSingle();

          if (reportCard) {
            const { data: subjectApps } = await supabase
              .from('subject_appreciations')
              .select('subject_id, appreciation')
              .eq('report_card_id', reportCard.id);

            if (subjectApps) {
              subjectApps.forEach((app: any) => {
                const subject = subjects.find(s => s.subject_id === app.subject_id);
                if (subject) {
                  subject.appreciation = app.appreciation;
                }
              });
            }
          }

          const studentFirstName = student.first_name_ar || student.first_name;
          const studentLastName = student.last_name_ar || student.last_name;

          return {
            student_id: student.id,
            student_name: `${studentFirstName} ${studentLastName}`,
            subjects,
            average: generalAverage,
            appreciation: reportCard?.teacher_appreciation || '',
            report_card_id: reportCard?.id,
          };
        })
      );

      studentsData.sort((a, b) => b.average - a.average);

      setStudentGrades(studentsData);

      const initialAppreciations: { [key: string]: string } = {};
      const initialSubjectAppreciations: { [key: string]: string } = {};
      studentsData.forEach((s) => {
        initialAppreciations[s.student_id] = s.appreciation || '';
        s.subjects.forEach(subject => {
          const key = `${s.student_id}-${subject.subject_id}`;
          initialSubjectAppreciations[key] = subject.appreciation || '';
        });
      });
      setAppreciations(initialAppreciations);
      setSubjectAppreciations(initialSubjectAppreciations);
    } catch (error) {
      console.error('Error loading bulletin:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAppreciation = async (studentId: string) => {
    try {
      const student = studentGrades.find((s) => s.student_id === studentId);
      if (!student) return;

      const period = `T${selectedTrimester}`;

      let reportCardId = student.report_card_id;

      if (reportCardId) {
        await supabase
          .from('report_cards')
          .update({ teacher_appreciation: appreciations[studentId] })
          .eq('id', reportCardId);
      } else {
        const { data: newReportCard } = await supabase
          .from('report_cards')
          .insert({
            student_id: studentId,
            class_id: selectedClassId,
            school_year_id: activeYear.id,
            period,
            academic_year: activeYear.name,
            general_average: student.average,
            published: false,
            teacher_appreciation: appreciations[studentId],
          })
          .select()
          .single();

        reportCardId = newReportCard?.id;
      }

      showMessage('success', t('reportCards.appreciationSavedSuccess'));
      loadClassBulletin(selectedClassId, selectedTrimester);
    } catch (error) {
      console.error('Error saving appreciation:', error);
      showMessage('error', t('reportCards.savingError'));
    }
  };

  const handleSaveSubjectAppreciation = async (studentId: string, subjectId: string) => {
    try {
      const student = studentGrades.find((s) => s.student_id === studentId);
      if (!student) return;

      let reportCardId = student.report_card_id;
      const period = `T${selectedTrimester}`;

      if (!reportCardId) {
        const { data: newReportCard } = await supabase
          .from('report_cards')
          .insert({
            student_id: studentId,
            class_id: selectedClassId,
            school_year_id: activeYear.id,
            period,
            academic_year: activeYear.name,
            general_average: student.average,
            published: false,
          })
          .select()
          .single();

        reportCardId = newReportCard?.id;
      }

      const appreciationKey = `${studentId}-${subjectId}`;
      const appreciation = subjectAppreciations[appreciationKey] || '';

      const { data: existing } = await supabase
        .from('subject_appreciations')
        .select('id')
        .eq('report_card_id', reportCardId)
        .eq('subject_id', subjectId)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('subject_appreciations')
          .update({
            appreciation,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
      } else {
        await supabase
          .from('subject_appreciations')
          .insert({
            report_card_id: reportCardId,
            subject_id: subjectId,
            teacher_id: user!.id,
            appreciation,
          });
      }

      showMessage('success', t('reportCards.subjectAppreciationSavedSuccess'));
      loadClassBulletin(selectedClassId, selectedTrimester);
    } catch (error) {
      console.error('Error saving subject appreciation:', error);
      showMessage('error', t('reportCards.savingError'));
    }
  };

  const handleSaveAllAppreciations = async () => {
    try {
      setLoading(true);
      const period = `T${selectedTrimester}`;

      for (const student of studentGrades) {
        let reportCardId = student.report_card_id;

        if (reportCardId) {
          await supabase
            .from('report_cards')
            .update({ teacher_appreciation: appreciations[student.student_id] || '' })
            .eq('id', reportCardId);
        } else {
          const { data: newReportCard } = await supabase
            .from('report_cards')
            .insert({
              student_id: student.student_id,
              class_id: selectedClassId,
              school_year_id: activeYear.id,
              period,
              academic_year: activeYear.name,
              general_average: student.average,
              published: false,
              teacher_appreciation: appreciations[student.student_id] || '',
            })
            .select()
            .single();
          reportCardId = newReportCard?.id;
        }

        if (reportCardId) {
          for (const subject of student.subjects) {
            if (!subject.subject_id) continue;
            const key = `${student.student_id}-${subject.subject_id}`;
            const appreciation = subjectAppreciations[key] ?? subject.appreciation ?? '';

            const { data: existing } = await supabase
              .from('subject_appreciations')
              .select('id, teacher_id')
              .eq('report_card_id', reportCardId)
              .eq('subject_id', subject.subject_id)
              .maybeSingle();

            if (existing) {
              if (existing.teacher_id === user!.id) {
                await supabase
                  .from('subject_appreciations')
                  .update({ appreciation, updated_at: new Date().toISOString() })
                  .eq('id', existing.id);
              } else {
                await supabase
                  .from('subject_appreciations')
                  .delete()
                  .eq('id', existing.id);
                await supabase
                  .from('subject_appreciations')
                  .insert({
                    report_card_id: reportCardId,
                    subject_id: subject.subject_id,
                    teacher_id: user!.id,
                    appreciation,
                  });
              }
            } else {
              await supabase
                .from('subject_appreciations')
                .insert({
                  report_card_id: reportCardId,
                  subject_id: subject.subject_id,
                  teacher_id: user!.id,
                  appreciation,
                });
            }
          }
        }
      }

      showMessage('success', t('reportCards.allAppreciationsSaved') || 'Appréciations enregistrées pour tous les élèves');
      loadClassBulletin(selectedClassId, selectedTrimester);
    } catch (error) {
      console.error('Error saving all appreciations:', error);
      showMessage('error', t('reportCards.savingError'));
    } finally {
      setLoading(false);
    }
  };

  const handlePublishBulletins = async () => {
    if (!confirm(t('reportCards.confirmPublish'))) {
      return;
    }

    try {
      setLoading(true);
      const period = `T${selectedTrimester}`;
      const totalStudents = studentGrades.length;

      for (let index = 0; index < studentGrades.length; index++) {
        const student = studentGrades[index];
        const rank = index + 1;

        const reportCardData = {
          student_id: student.student_id,
          class_id: selectedClassId,
          school_year_id: activeYear.id,
          period,
          academic_year: activeYear.name,
          general_average: student.average,
          rank,
          total_students: totalStudents,
          published: true,
          teacher_appreciation: appreciations[student.student_id] || '',
        };

        if (student.report_card_id) {
          await supabase
            .from('report_cards')
            .update(reportCardData)
            .eq('id', student.report_card_id);
        } else {
          await supabase.from('report_cards').insert(reportCardData);
        }
      }

      alert(t('reportCards.publishedSuccess'));
      loadClassBulletin(selectedClassId, selectedTrimester);
    } catch (error) {
      console.error('Error publishing bulletins:', error);
      alert(t('reportCards.publishingError'));
    } finally {
      setLoading(false);
    }
  };

  const loadBulletins = async () => {
    if (!activeYear) return;

    try {
      setLoading(true);
      const studentId = user?.role === 'student' ? user.id : selectedChild?.id;

      if (!studentId) return;

      const { data: reportCards } = await supabase
        .from('report_cards')
        .select(`
          id, period, academic_year, general_average, rank, total_students, teacher_appreciation, class_id,
          student:students!report_cards_student_id_fkey(
            users!students_id_fkey(first_name, last_name, first_name_ar, last_name_ar)
          ),
          class:classes(id, name, level)
        `)
        .eq('student_id', studentId)
        .eq('school_year_id', activeYear.id)
        .eq('published', true)
        .order('period', { ascending: false });

      if (!reportCards) return;

      const bulletinsData: BulletinDetail[] = await Promise.all(
        reportCards.map(async (card: any) => {
          const trimester = parseInt(card.period.replace('T', ''));
          const classId = card.class_id || card.class.id || '';

          const { data: classSubjects } = await supabase
            .from('class_subjects')
            .select('subject_id, coefficient')
            .eq('class_id', classId);

          const subjectCoefficients = new Map(
            classSubjects?.map(cs => [cs.subject_id, cs.coefficient]) || []
          );

          const { data: grades } = await supabase
            .from('grades')
            .select(`
              exam_name, grade_value, coefficient, date, subject_id,
              subject:subjects(name, name_ar)
            `)
            .eq('student_id', studentId)
            .eq('class_id', classId)
            .eq('trimester', trimester)
            .gt('grade_value', 0);

          const subjectMap: { [key: string]: SubjectDetail } = {};
          const subjectIdMap: { [key: string]: string } = {};

          grades?.forEach((grade: any) => {
            const subjectName = i18n.language === 'ar' ? (grade.subject.name_ar || grade.subject.name) : grade.subject.name;
            const subjectId = grade.subject_id;

            if (!subjectMap[subjectName]) {
              subjectMap[subjectName] = {
                subject_id: subjectId,
                subject_name: subjectName,
                exams: [],
                average: 0,
              };
            }


            subjectIdMap[subjectName] = subjectId;

            subjectMap[subjectName].exams.push({
              exam_name: grade.exam_name,
              grade_value: grade.grade_value,
              coefficient: grade.coefficient,
              date: grade.date,
              subject_name: subjectName,
            });
          });

          for (const grade of grades || []) {
            const { data: allGrades } = await supabase
              .from('grades')
              .select('grade_value, subject_id')
              .eq('exam_name', grade.exam_name)
              .eq('subject_id', grade.subject_id)
              .eq('class_id', classId)
              .eq('trimester', trimester)
              .eq('date', grade.date)
              .gt('grade_value', 0);

            if (allGrades && allGrades.length > 0) {
              const gradeValues = allGrades.map(g => g.grade_value);
              const classAverage = gradeValues.reduce((sum, val) => sum + val, 0) / gradeValues.length;
              const minGrade = Math.min(...gradeValues);
              const maxGrade = Math.max(...gradeValues);

              const subjectName = i18n.language === 'ar' ? (grade.subject.name_ar || grade.subject.name) : grade.subject.name;
              const subject = Object.values(subjectMap).find(s => s.subject_name === subjectName);
              if (subject) {
                subject.exams.forEach(exam => {
                  if (exam.exam_name === grade.exam_name && exam.date === grade.date) {
                    exam.class_average = classAverage;
                    exam.min_grade = minGrade;
                    exam.max_grade = maxGrade;
                  }
                });
              }
            }
          }

          Object.values(subjectMap).forEach((subject) => {
            const subjectId = subjectIdMap[subject.subject_name];
            const totalCoeff = subject.exams.reduce((sum, e) => sum + e.coefficient, 0);
            const weighted = subject.exams.reduce(
              (sum, e) => sum + (e.grade_value * e.coefficient),
              0
            );
            subject.average = totalCoeff > 0 ? weighted / totalCoeff : 0;
            subject.coefficient = subjectCoefficients.get(subjectId) || 1;
          });

          const { data: subjectApps } = await supabase
            .from('subject_appreciations')
            .select('subject_id, appreciation')
            .eq('report_card_id', card.id);

          if (subjectApps) {
            subjectApps.forEach((app: any) => {
              const subjectName = Object.keys(subjectIdMap).find(name => subjectIdMap[name] === app.subject_id);
              if (subjectName && subjectMap[subjectName]) {
                subjectMap[subjectName].appreciation = app.appreciation;
              }
            });
          }

          const { data: classAverages } = await supabase
            .from('report_cards')
            .select('general_average')
            .eq('period', card.period)
            .eq('class_id', classId)
            .eq('school_year_id', activeYear.id)
            .gt('general_average', 0);

          let classAvg, minAvg, maxAvg;
          if (classAverages && classAverages.length > 0) {
            const averages = classAverages.map(c => c.general_average);
            classAvg = averages.reduce((sum, val) => sum + val, 0) / averages.length;
            minAvg = Math.min(...averages);
            maxAvg = Math.max(...averages);
          }

          return {
            id: card.id,
            period: card.period,
            academic_year: card.academic_year,
            general_average: card.general_average,
            rank: card.rank,
            total_students: card.total_students,
            teacher_appreciation: card.teacher_appreciation,
            subjects: Object.values(subjectMap),
            student: {
              first_name: card.student.users.first_name,
              last_name: card.student.users.last_name,
              first_name_ar: card.student.users.first_name_ar,
              last_name_ar: card.student.users.last_name_ar,
            },
            class: card.class,
            class_average: classAvg,
            min_average: minAvg,
            max_average: maxAvg,
          };
        })
      );

      setBulletins(bulletinsData);
    } catch (error) {
      console.error('Error loading bulletins:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadBulletin = async (bulletin: BulletinDetail) => {
    try {
      const [settingsResult, schoolResult, classSubjectsResult] = await Promise.all([
        supabase.from('school_settings').select('*').eq('school_id', user!.school_id!).maybeSingle(),
        supabase.from('schools').select('name, name_ar, address, phone, email').eq('id', user!.school_id!).single(),
        supabase.from('class_subjects').select('subject_id, coefficient').eq('class_id', bulletin.class.id || ''),
      ]);

      const settings = settingsResult.data;
      const schoolData = schoolResult.data;
      const subjectCoefficients = new Map(
        (classSubjectsResult.data || []).map(cs => [cs.subject_id, cs.coefficient])
      );

      const trimesterNum = bulletin.period.replace('T', '');

      const formattedSubjects = await Promise.all(
        bulletin.subjects.map(async (subject) => {
          const subjectId = subject.subject_id;
          const coeff = subjectCoefficients.get(subjectId) || subject.coefficient || 1;

          const { data: allStudentAverages } = await supabase
            .from('grades')
            .select('student_id, grade_value, coefficient')
            .eq('subject_id', subjectId)
            .eq('class_id', bulletin.class.id || '')
            .eq('trimester', parseInt(trimesterNum))
            .gt('grade_value', 0);

          let subjectClassAvg: number | undefined;
          let subjectMin: number | undefined;
          let subjectMax: number | undefined;

          if (allStudentAverages && allStudentAverages.length > 0) {
            const studentMap = new Map<string, { sum: number; totalCoeff: number }>();
            allStudentAverages.forEach(g => {
              if (!studentMap.has(g.student_id)) {
                studentMap.set(g.student_id, { sum: 0, totalCoeff: 0 });
              }
              const s = studentMap.get(g.student_id)!;
              s.sum += g.grade_value * g.coefficient;
              s.totalCoeff += g.coefficient;
            });

            const studentAvgs = Array.from(studentMap.values())
              .filter(s => s.totalCoeff > 0)
              .map(s => s.sum / s.totalCoeff);

            if (studentAvgs.length > 0) {
              subjectClassAvg = studentAvgs.reduce((a, b) => a + b, 0) / studentAvgs.length;
              subjectMin = Math.min(...studentAvgs);
              subjectMax = Math.max(...studentAvgs);
            }
          }

          return {
            subject_name: subject.subject_name,
            average: subject.average,
            coefficient: coeff,
            class_average: subjectClassAvg,
            min_grade: subjectMin,
            max_grade: subjectMax,
            appreciation: subject.appreciation,
            exams: subject.exams,
          };
        })
      );

      const bulletinData = {
        student: {
          first_name: bulletin.student.first_name_ar || bulletin.student.first_name,
          last_name: bulletin.student.last_name_ar || bulletin.student.last_name,
        },
        class: bulletin.class,
        period: `الثلاثي ${trimesterNum}`,
        academic_year: bulletin.academic_year,
        general_average: bulletin.general_average,
        rank: bulletin.rank,
        total_students: bulletin.total_students,
        class_average: bulletin.class_average,
        min_average: bulletin.min_average,
        max_average: bulletin.max_average,
        teacher_appreciation: bulletin.teacher_appreciation,
        subjects: formattedSubjects
      };

      await generateBulletinPDF(bulletinData, schoolData, settings);
    } catch (error) {
      console.error('Error downloading bulletin:', error);
      alert(t('reportCards.downloadError'));
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">{t('common.loading')}</div>
      </div>
    );
  }

  if (user?.role === 'teacher') {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
          <h1 className="text-4xl font-bold mb-2">{t('reportCards.classReportCards')}</h1>
          <p className="text-xl opacity-90">{t('reportCards.teacherView')}</p>
        </div>

        {savedMessage && (
          <div className={`mb-6 p-4 rounded-lg ${savedMessage.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            <p className={`text-sm font-medium ${savedMessage.type === 'success' ? 'text-green-800' : 'text-red-800'}`}>
              {savedMessage.text}
            </p>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('users.class')}</label>
              <select
                value={selectedClassId}
                onChange={async (e) => {
                  const classId = e.target.value;
                  setSelectedClassId(classId);

                  const { data } = await supabase
                    .from('teacher_assignments')
                    .select('subject_id')
                    .eq('teacher_id', user!.id)
                    .eq('class_id', classId);

                  const subjectIds = data?.map((item: any) => item.subject_id) || [];
                  setTeacherSubjects(subjectIds);

                  loadClassBulletin(classId, selectedTrimester);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} - {cls.level}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('reportCards.trimester')}</label>
              <select
                value={selectedTrimester}
                onChange={(e) => {
                  setSelectedTrimester(parseInt(e.target.value));
                  loadClassBulletin(selectedClassId, parseInt(e.target.value));
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value={1}>{t('reportCards.trimester1')}</option>
                <option value={2}>{t('reportCards.trimester2')}</option>
                <option value={3}>{t('reportCards.trimester3')}</option>
              </select>
            </div>
          </div>

          {studentGrades.length > 0 && (
            <div className="flex gap-3">
              <button
                onClick={handleSaveAllAppreciations}
                disabled={loading}
                className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                <Save className="w-5 h-5" />
                <span>{t('reportCards.saveAllAppreciations') || 'Enregistrer tous les commentaires'}</span>
              </button>
              <button
                onClick={handlePublishBulletins}
                disabled={loading}
                className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-5 h-5" />
                <span>{t('reportCards.publishAll')}</span>
              </button>
            </div>
          )}
        </div>

        {studentGrades.length === 0 ? (
          <div className="bg-gray-50 rounded-xl p-8 text-center">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600">{t('reportCards.noGradesForTrimester')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {studentGrades.map((student, index) => (
              <div key={student.student_id} className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{student.student_name}</h3>
                    <p className="text-sm text-gray-600">{t('reportCards.rank')}: {index + 1}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-600">
                      {student.average.toFixed(2)}/20
                    </div>
                    <p className="text-sm text-gray-600">{t('reportCards.average')}</p>
                  </div>
                </div>

                <div className="mb-4">
                  <h4 className="font-semibold text-gray-900 mb-3">{t('reportCards.subjectDetail')}</h4>
                  <div className="space-y-3">
                    {student.subjects.map((subject, subIdx) => (
                      <div key={subIdx} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h5 className="font-semibold text-gray-900">{subject.subject_name}</h5>
                            <span className="text-xs text-gray-500">{t('reportCards.coeff')}: {subject.coefficient || 1}</span>
                          </div>
                          <span className="text-lg font-bold text-blue-600">
                            {subject.average.toFixed(2)}/20
                          </span>
                        </div>
                        <div className="space-y-2">
                          {subject.exams.map((exam, examIdx) => (
                            <div key={examIdx} className="bg-white rounded p-3 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-700">{exam.exam_name}</span>
                                <div className="flex items-center space-x-2">
                                  <span className="text-xs text-gray-500">{t('reportCards.coeff')}: {exam.coefficient}</span>
                                  <span className="font-bold text-blue-600">{exam.grade_value}/20</span>
                                </div>
                              </div>
                              {exam.class_average !== undefined && (
                                <div className="flex items-center space-x-4 text-xs text-gray-600">
                                  <span>{t('reportCards.classAvg')}: {exam.class_average.toFixed(2)}/20</span>
                                  <span>{t('reportCards.min')}: {exam.min_grade}/20</span>
                                  <span>{t('reportCards.max')}: {exam.max_grade}/20</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {teacherSubjects.includes(subject.subject_id) && (
                          <div className="mt-3">
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              {t('reportCards.appreciationFor')} {subject.subject_name}
                            </label>
                            <textarea
                              value={subjectAppreciations[`${student.student_id}-${subject.subject_id}`] ?? subject.appreciation ?? ''}
                              onChange={(e) => {
                                const key = `${student.student_id}-${subject.subject_id}`;
                                setSubjectAppreciations({ ...subjectAppreciations, [key]: e.target.value });
                              }}
                              rows={2}
                              placeholder={t('reportCards.enterSubjectAppreciation')}
                              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('reportCards.appreciation')}
                  </label>
                  <textarea
                    value={appreciations[student.student_id] || ''}
                    onChange={(e) =>
                      setAppreciations({ ...appreciations, [student.student_id]: e.target.value })
                    }
                    rows={3}
                    placeholder={t('reportCards.enterAppreciation')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const filteredBulletins = selectedTrimesterFilter === 'all'
    ? bulletins
    : bulletins.filter(b => b.period === `T${selectedTrimesterFilter}`);

  const yearAverage = bulletins.length === 3
    ? bulletins.reduce((sum, b) => sum + b.general_average, 0) / 3
    : null;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <h1 className="text-4xl font-bold mb-2">{t('reportCards.myReportCards')}</h1>
        <p className="text-xl opacity-90">{t('reportCards.viewReportCards')}</p>
      </div>

      {bulletins.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('reportCards.filter')}</label>
              <select
                value={selectedTrimesterFilter}
                onChange={(e) => setSelectedTrimesterFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">{t('reportCards.allTrimesters')}</option>
                <option value="1">{t('reportCards.trimester1')}</option>
                <option value="2">{t('reportCards.trimester2')}</option>
                <option value="3">{t('reportCards.trimester3')}</option>
              </select>
            </div>
            {yearAverage && (
              <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-lg p-4 text-white">
                <p className="text-sm text-green-100 mb-1">{t('reportCards.yearlyAverage')}</p>
                <p className="text-3xl font-bold">{yearAverage.toFixed(2)}/20</p>
              </div>
            )}
          </div>
        </div>
      )}

      {filteredBulletins.length === 0 ? (
        <div className="bg-gray-50 rounded-xl p-8 text-center">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600">{t('reportCards.noReportCards')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBulletins.map((bulletin) => (
            <div key={bulletin.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div
                onClick={() =>
                  setExpandedBulletin(expandedBulletin === bulletin.id ? null : bulletin.id)
                }
                className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white cursor-pointer hover:from-blue-700 hover:to-blue-800 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold mb-1">
                      {t('reportCards.trimester')} {bulletin.period.replace('T', '')}
                    </h3>
                    <p className="text-blue-100">{bulletin.academic_year}</p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <div className="text-3xl font-bold">{bulletin.general_average.toFixed(2)}</div>
                      <p className="text-sm text-blue-100">{t('reportCards.average')}</p>
                    </div>
                    {expandedBulletin === bulletin.id ? (
                      <ChevronUp className="w-6 h-6" />
                    ) : (
                      <ChevronDown className="w-6 h-6" />
                    )}
                  </div>
                </div>
              </div>

              {expandedBulletin === bulletin.id && (
                <div className="p-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="bg-blue-50 rounded-lg p-4">
                      <div className="flex items-center space-x-2 mb-1">
                        <Award className="w-5 h-5 text-blue-600" />
                        <span className="text-sm text-gray-600">{t('reportCards.ranking')}</span>
                      </div>
                      <p className="text-2xl font-bold text-blue-600">
                        {bulletin.rank}/{bulletin.total_students}
                      </p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-4">
                      <div className="flex items-center space-x-2 mb-1">
                        <TrendingUp className="w-5 h-5 text-green-600" />
                        <span className="text-sm text-gray-600">{t('users.class')}</span>
                      </div>
                      <p className="text-lg font-bold text-green-600">
                        {bulletin.class.name} - {bulletin.class.level}
                      </p>
                    </div>
                    {bulletin.class_average !== undefined && (
                      <>
                        <div className="bg-purple-50 rounded-lg p-4">
                          <div className="flex items-center space-x-2 mb-1">
                            <Users className="w-5 h-5 text-purple-600" />
                            <span className="text-sm text-gray-600">{t('reportCards.classAvg')}</span>
                          </div>
                          <p className="text-xl font-bold text-purple-600">
                            {bulletin.class_average.toFixed(2)}/20
                          </p>
                        </div>
                        <div className="bg-orange-50 rounded-lg p-4">
                          <div className="flex items-center space-x-2 mb-1">
                            <BarChart3 className="w-5 h-5 text-orange-600" />
                            <span className="text-sm text-gray-600">{t('reportCards.minMax')}</span>
                          </div>
                          <p className="text-sm font-bold text-orange-600">
                            {bulletin.min_average?.toFixed(2)} - {bulletin.max_average?.toFixed(2)}
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mb-6">
                    <h4 className="font-semibold text-gray-900 mb-3">{t('reportCards.subjectDetail')}</h4>
                    {bulletin.subjects.map((subject, idx) => (
                      <div key={idx} className="mb-4 p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h5 className="font-semibold text-gray-900">{subject.subject_name}</h5>
                            <span className="text-xs text-gray-500">{t('reportCards.coeff')}: {subject.coefficient || 1}</span>
                          </div>
                          <span className="text-lg font-bold text-blue-600">
                            {subject.average.toFixed(2)}/20
                          </span>
                        </div>
                        <div className="space-y-2">
                          {subject.exams.map((exam, examIdx) => (
                            <div key={examIdx} className="bg-white rounded p-3 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-700">{exam.exam_name}</span>
                                <div className="flex items-center space-x-2">
                                  <span className="text-xs text-gray-500">{t('reportCards.coeff')}: {exam.coefficient}</span>
                                  <span className="font-bold text-blue-600">{exam.grade_value}/20</span>
                                </div>
                              </div>
                              {exam.class_average !== undefined && (
                                <div className="flex items-center space-x-4 text-xs text-gray-600">
                                  <span>{t('reportCards.classAvg')}: {exam.class_average.toFixed(2)}/20</span>
                                  <span>{t('reportCards.min')}: {exam.min_grade}/20</span>
                                  <span>{t('reportCards.max')}: {exam.max_grade}/20</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {subject.appreciation && (
                          <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                            <p className="text-xs font-semibold text-gray-700 mb-1">{t('reportCards.teacherAppreciation')}</p>
                            <p className="text-sm text-gray-800">{subject.appreciation}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {bulletin.teacher_appreciation && (
                    <div className="mb-4 p-4 bg-yellow-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900 mb-2">{t('reportCards.teacherAppreciation')}</h4>
                      <p className="text-gray-700">{bulletin.teacher_appreciation}</p>
                    </div>
                  )}

                  <button
                    onClick={() => downloadBulletin(bulletin)}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Download className="w-5 h-5" />
                    <span>{t('reportCards.downloadPDF')}</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
