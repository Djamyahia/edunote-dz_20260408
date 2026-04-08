import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { BookOpen, Plus, Save, X, Edit2, Trash2 } from 'lucide-react';

interface Class {
  id: string;
  name: string;
  level: string;
}

interface Subject {
  id: string;
  name: string;
}

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

interface Exam {
  id: string;
  exam_name: string;
  subject_id: string;
  subject_name: string;
  class_id: string;
  trimester: number;
  coefficient: number;
  date: string;
}

interface GradeEntry {
  student_id: string;
  grade_value: number | null;
  grade_id?: string;
}

export default function GradeManagement() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'list' | 'create' | 'enter' | 'edit'>('list');

  const [examForm, setExamForm] = useState({
    exam_name: '',
    trimester: 1,
    coefficient: 100,
    date: new Date().toISOString().split('T')[0],
  });

  const [editingExam, setEditingExam] = useState<Exam | null>(null);

  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [gradeEntries, setGradeEntries] = useState<{ [key: string]: GradeEntry }>({});

  useEffect(() => {
    if (activeYear) {
      loadTeacherData();
    }
  }, [activeYear]);

  useEffect(() => {
    if (selectedClassId && selectedSubjectId) {
      loadExams();
    }
  }, [selectedClassId, selectedSubjectId]);

  const loadTeacherData = async () => {
    if (!activeYear) {
      setClasses([]);
      setSubjects([]);
      setLoading(false);
      return;
    }

    try {
      const { data: assignments } = await supabase
        .from('teacher_assignments')
        .select(`
          class:classes!inner(id, name, level, school_year_id),
          subject:subjects(id, name)
        `)
        .eq('teacher_id', user!.id)
        .eq('class.school_year_id', activeYear.id);

      if (!assignments) return;

      const uniqueClasses = Array.from(
        new Map(assignments.map((item: any) => [item.class.id, item.class])).values()
      ) as Class[];

      const uniqueSubjects = Array.from(
        new Map(assignments.map((item: any) => [item.subject.id, item.subject])).values()
      ) as Subject[];

      setClasses(uniqueClasses);
      setSubjects(uniqueSubjects);

      if (uniqueClasses.length > 0) setSelectedClassId(uniqueClasses[0].id);
      if (uniqueSubjects.length > 0) setSelectedSubjectId(uniqueSubjects[0].id);
    } catch (error) {
      console.error('Error loading teacher data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadExams = async () => {
    try {
      const { data } = await supabase
        .from('grades')
        .select('id, exam_name, subject_id, class_id, trimester, coefficient, date, subject:subjects(name)')
        .eq('teacher_id', user!.id)
        .eq('class_id', selectedClassId)
        .eq('subject_id', selectedSubjectId)
        .order('date', { ascending: false });

      const uniqueExams = Array.from(
        new Map(
          data?.map((grade: any) => [
            `${grade.exam_name}-${grade.trimester}-${grade.date}`,
            {
              id: grade.id,
              exam_name: grade.exam_name,
              subject_id: grade.subject_id,
              subject_name: grade.subject.name,
              class_id: grade.class_id,
              trimester: grade.trimester,
              coefficient: grade.coefficient,
              date: grade.date,
            },
          ])
        ).values()
      ) as Exam[];

      setExams(uniqueExams);
    } catch (error) {
      console.error('Error loading exams:', error);
    }
  };

  const handleCreateExam = () => {
    setView('create');
    setExamForm({
      exam_name: '',
      trimester: 1,
      coefficient: 100,
      date: new Date().toISOString().split('T')[0],
    });
  };

  const handleSaveExam = async () => {
    if (!examForm.exam_name.trim()) {
      alert(t('grades.enterExamName'));
      return;
    }

    if (!activeYear) {
      alert(t('grades.noActiveYear'));
      return;
    }

    try {
      const { data: enrollments } = await supabase
        .from('class_enrollments')
        .select('student_id')
        .eq('class_id', selectedClassId)
        .eq('school_year_id', activeYear.id);

      if (!enrollments || enrollments.length === 0) {
        alert(t('grades.noStudentsInClass'));
        return;
      }

      const gradesData = enrollments.map((enrollment) => ({
        student_id: enrollment.student_id,
        subject_id: selectedSubjectId,
        class_id: selectedClassId,
        teacher_id: user!.id,
        school_year_id: activeYear.id,
        title: examForm.exam_name,
        exam_name: examForm.exam_name,
        grade_value: 0,
        coefficient: examForm.coefficient,
        trimester: examForm.trimester,
        date: examForm.date,
      }));

      const { error, data: insertedGrades } = await supabase.from('grades').insert(gradesData).select('id');

      if (error) throw error;

      await loadExams();

      const newExam: Exam = {
        id: insertedGrades?.[0]?.id || '',
        exam_name: examForm.exam_name,
        subject_id: selectedSubjectId,
        subject_name: subjects.find((s) => s.id === selectedSubjectId)?.name || '',
        class_id: selectedClassId,
        trimester: examForm.trimester,
        coefficient: examForm.coefficient,
        date: examForm.date,
      };

      handleEnterGrades(newExam);
    } catch (error) {
      console.error('Error creating exam:', error);
      alert(t('grades.examCreationError'));
    }
  };

  const handleEnterGrades = async (exam: Exam) => {
    setSelectedExam(exam);
    setView('enter');

    try {
      console.log('Loading students for class:', exam.class_id);

      const { data: enrollments, error: enrollmentError } = await supabase
        .from('class_enrollments')
        .select(`
          student_id,
          student:students!class_enrollments_student_id_fkey(
            id,
            user:users!students_id_fkey(first_name, last_name)
          )
        `)
        .eq('class_id', exam.class_id);

      if (enrollmentError) {
        console.error('Error loading enrollments:', enrollmentError);
        alert(`${t('grades.enrollmentLoadError')}: ${enrollmentError.message}`);
        return;
      }

      console.log('Enrollments data:', enrollments);

      const studentList = enrollments?.map((e: any) => ({
        id: e.student_id,
        first_name: e.student.user.first_name,
        last_name: e.student.user.last_name,
      })) || [];

      console.log('Student list:', studentList);
      setStudents(studentList);

      const { data: existingGrades, error: gradesError } = await supabase
        .from('grades')
        .select('id, student_id, grade_value')
        .eq('teacher_id', user!.id)
        .eq('class_id', exam.class_id)
        .eq('subject_id', exam.subject_id)
        .eq('exam_name', exam.exam_name)
        .eq('trimester', exam.trimester)
        .eq('date', exam.date);

      if (gradesError) {
        console.error('Error loading grades:', gradesError);
      }

      console.log('Existing grades:', existingGrades);

      const entries: { [key: string]: GradeEntry } = {};
      studentList.forEach((student) => {
        const existing = existingGrades?.find((g) => g.student_id === student.id);
        entries[student.id] = {
          student_id: student.id,
          grade_value: existing?.grade_value ?? null,
          grade_id: existing?.id,
        };
      });

      console.log('Grade entries:', entries);
      setGradeEntries(entries);
    } catch (error) {
      console.error('Error loading students:', error);
      alert(t('grades.studentsLoadError'));
    }
  };

  const handleGradeChange = (studentId: string, value: string) => {
    const numValue = value === '' ? null : parseFloat(value);
    setGradeEntries({
      ...gradeEntries,
      [studentId]: {
        ...gradeEntries[studentId],
        grade_value: numValue,
      },
    });
  };

  const handleSaveGrades = async () => {
    try {
      const updates = Object.values(gradeEntries).filter((entry) => entry.grade_id);

      for (const entry of updates) {
        if (entry.grade_value !== null) {
          await supabase
            .from('grades')
            .update({ grade_value: entry.grade_value })
            .eq('id', entry.grade_id!);
        }
      }

      alert(t('grades.gradesSavedSuccess'));
      setView('list');
    } catch (error) {
      console.error('Error saving grades:', error);
      alert(t('grades.gradesSavingError'));
    }
  };

  const handleEditExam = (exam: Exam) => {
    setEditingExam(exam);
    setExamForm({
      exam_name: exam.exam_name,
      trimester: exam.trimester,
      coefficient: exam.coefficient,
      date: exam.date,
    });
    setView('edit');
  };

  const handleUpdateExam = async () => {
    if (!editingExam) return;

    try {
      await supabase
        .from('grades')
        .update({
          exam_name: examForm.exam_name,
          coefficient: examForm.coefficient,
          trimester: examForm.trimester,
          date: examForm.date,
        })
        .eq('teacher_id', user!.id)
        .eq('class_id', editingExam.class_id)
        .eq('subject_id', editingExam.subject_id)
        .eq('exam_name', editingExam.exam_name)
        .eq('trimester', editingExam.trimester)
        .eq('date', editingExam.date);

      alert(t('grades.examUpdatedSuccess'));
      setEditingExam(null);
      setView('list');
      loadExams();
    } catch (error) {
      console.error('Error updating exam:', error);
      alert(t('grades.examUpdateError'));
    }
  };

  const handleDeleteExam = async (exam: Exam) => {
    if (!confirm(t('grades.confirmDeleteExam'))) {
      return;
    }

    try {
      await supabase
        .from('grades')
        .delete()
        .eq('teacher_id', user!.id)
        .eq('class_id', exam.class_id)
        .eq('subject_id', exam.subject_id)
        .eq('exam_name', exam.exam_name)
        .eq('trimester', exam.trimester)
        .eq('date', exam.date);

      alert(t('grades.examDeletedSuccess'));
      loadExams();
    } catch (error) {
      console.error('Error deleting exam:', error);
      alert(t('grades.examDeleteError'));
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">{t('common.loading')}</div>
      </div>
    );
  }

  if (classes.length === 0 || subjects.length === 0) {
    return (
      <div className="p-6">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">{t('grades.noClassOrSubjectAssigned')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <h1 className="text-4xl font-bold mb-2">{t('grades.management')}</h1>
        <p className="text-xl opacity-90">{t('grades.manageDescription')}</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center space-x-3">
          <div>
            <label className="text-sm font-medium text-slate-700">{t('users.class')}:</label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="ml-2 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} - {cls.level}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">{t('grades.subject')}:</label>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="ml-2 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {view === 'list' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">{t('grades.myExams')}</h2>
            <button
              onClick={handleCreateExam}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-5 h-5" />
              <span>{t('grades.createExam')}</span>
            </button>
          </div>

          {exams.length === 0 ? (
            <div className="bg-gray-50 rounded-xl p-8 text-center">
              <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">{t('grades.noExamsCreated')}</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {exams.map((exam) => (
                <div key={exam.id} className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">{exam.exam_name}</h3>
                      <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                        <span>{t('reportCards.trimester')} {exam.trimester}</span>
                        <span>{t('reportCards.coeff')}: {exam.coefficient}%</span>
                        <span>{new Date(exam.date).toLocaleDateString('fr-FR')}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleEnterGrades(exam)}
                        className="flex items-center space-x-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                      >
                        <Edit2 className="w-4 h-4" />
                        <span>{t('grades.enterGrades')}</span>
                      </button>
                      <button
                        onClick={() => handleEditExam(exam)}
                        className="flex items-center space-x-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        <Edit2 className="w-4 h-4" />
                        <span>{t('common.edit')}</span>
                      </button>
                      <button
                        onClick={() => handleDeleteExam(exam)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'create' && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">{t('grades.createExam')}</h2>
            <button
              onClick={() => setView('list')}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('grades.examName')}
              </label>
              <input
                type="text"
                value={examForm.exam_name}
                onChange={(e) => setExamForm({ ...examForm, exam_name: e.target.value })}
                placeholder={t('grades.examNamePlaceholder')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('reportCards.trimester')}</label>
                <select
                  value={examForm.trimester}
                  onChange={(e) => setExamForm({ ...examForm, trimester: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value={1}>{t('reportCards.trimester1')}</option>
                  <option value={2}>{t('reportCards.trimester2')}</option>
                  <option value={3}>{t('reportCards.trimester3')}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('grades.coefficientPercent')}
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={examForm.coefficient}
                  onChange={(e) =>
                    setExamForm({ ...examForm, coefficient: parseFloat(e.target.value) })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('grades.date')}</label>
                <input
                  type="date"
                  value={examForm.date}
                  onChange={(e) => setExamForm({ ...examForm, date: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                onClick={() => setView('list')}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleSaveExam}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Save className="w-5 h-5" />
                <span>{t('grades.createExamButton')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'edit' && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">{t('grades.editExam')}</h2>
            <button
              onClick={() => setView('list')}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nom de l'examen
              </label>
              <input
                type="text"
                value={examForm.exam_name}
                onChange={(e) => setExamForm({ ...examForm, exam_name: e.target.value })}
                placeholder="Ex: Contrôle chapitre 3"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Trimestre</label>
                <select
                  value={examForm.trimester}
                  onChange={(e) => setExamForm({ ...examForm, trimester: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value={1}>1er Trimestre</option>
                  <option value={2}>2ème Trimestre</option>
                  <option value={3}>3ème Trimestre</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Coefficient
                </label>
                <input
                  type="number"
                  min="0"
                  value={examForm.coefficient}
                  onChange={(e) =>
                    setExamForm({ ...examForm, coefficient: parseFloat(e.target.value) })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  value={examForm.date}
                  onChange={(e) => setExamForm({ ...examForm, date: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                onClick={() => setView('list')}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleUpdateExam}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Save className="w-5 h-5" />
                <span>{t('grades.saveChanges')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'enter' && selectedExam && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{selectedExam.exam_name}</h2>
              <p className="text-sm text-gray-600">
                Trimestre {selectedExam.trimester} - Coefficient: {selectedExam.coefficient}%
              </p>
            </div>
            <button
              onClick={() => setView('list')}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2 mb-6">
            {students.map((student) => (
              <div
                key={student.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
              >
                <span className="font-medium text-gray-900">
                  {student.first_name} {student.last_name}
                </span>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="0.5"
                    value={gradeEntries[student.id]?.grade_value ?? ''}
                    onChange={(e) => handleGradeChange(student.id, e.target.value)}
                    placeholder={t('grades.grade')}
                    className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-gray-600">/ 20</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t">
            <button
              onClick={() => setView('list')}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={handleSaveGrades}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Save className="w-5 h-5" />
              <span>{t('grades.saveGrades')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
