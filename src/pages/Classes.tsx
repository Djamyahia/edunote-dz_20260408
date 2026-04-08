import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  School, Users, Edit2, Trash2, Plus, ArrowLeft, BookOpen, Eye, Download, X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';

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

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth?: string;
  gender: string;
}

export default function Classes() {
  const { t, i18n } = useTranslation();
  const { school } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [classTeachers, setClassTeachers] = useState<any[]>([]);
  const [classSubjects, setClassSubjects] = useState<any[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    level: '',
    capacity: 0,
    main_teacher_id: ''
  });
  const [showManageStudentsModal, setShowManageStudentsModal] = useState(false);
  const [showManageTeachersModal, setShowManageTeachersModal] = useState(false);
  const [showManageSubjectsModal, setShowManageSubjectsModal] = useState(false);
  const [availableStudents, setAvailableStudents] = useState<Student[]>([]);
  const [availableTeachers, setAvailableTeachers] = useState<any[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<any[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    level: '',
    cycle: 'moyen',
    capacity: 30,
    main_teacher_id: '',
    academic_year: '',
    school_year_id: ''
  });

  const MOYEN_LEVELS = ['1AM', '2AM', '3AM', '4AM'];
  const LYCEE_LEVELS = ['1AS', '2AS', '3AS'];
  const PRIMAIRE_LEVELS = ['1AP', '2AP', '3AP', '4AP', '5AP'];
  const [teachers, setTeachers] = useState<any[]>([]);
  const [schoolYears, setSchoolYears] = useState<any[]>([]);

  useEffect(() => {
    if (yearLoading || !school) return;

    loadClasses();
    loadTeachers();
    loadSchoolYears();
  }, [activeYear, school, yearLoading]);

  const loadClasses = async () => {
    if (!activeYear) {
      setClasses([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const { data } = await supabase
        .from('classes')
        .select(`
          id, name, level, capacity, academic_year,
          main_teacher:users!classes_main_teacher_id_fkey(first_name, last_name),
          students:class_enrollments(count)
        `)
        .eq('school_id', school!.id)
        .eq('school_year_id', activeYear.id)
        .order('name');

      setClasses(data || []);
    } catch (error) {
      console.error('Error loading classes:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadClassStudents = async (classId: string) => {
    try {
      const { data, error } = await supabase
        .from('class_enrollments')
        .select(`
          student_id,
          students!class_enrollments_student_id_fkey(
            id,
            date_of_birth,
            gender,
            users!students_id_fkey(
              first_name,
              last_name,
              email
            )
          )
        `)
        .eq('class_id', classId);

      if (error) {
        console.error('Error loading students:', error);
        setStudents([]);
        return;
      }

      const studentsList = data?.map((enrollment: any) => ({
        id: enrollment.students.id,
        first_name: enrollment.students.users.first_name,
        last_name: enrollment.students.users.last_name,
        email: enrollment.students.users.email,
        date_of_birth: enrollment.students.date_of_birth,
        gender: enrollment.students.gender,
      })) || [];

      setStudents(studentsList);
    } catch (error) {
      console.error('Error loading students:', error);
      setStudents([]);
    }
  };

  const loadClassTeachers = async (classId: string) => {
    try {
      const { data } = await supabase
        .from('teacher_assignments')
        .select(`
          id,
          teacher:users!teacher_assignments_teacher_id_fkey(first_name, last_name, email),
          subject:subjects(name, code)
        `)
        .eq('class_id', classId);

      setClassTeachers(data || []);
    } catch (error) {
      console.error('Error loading class teachers:', error);
    }
  };

  const loadClassSubjects = async (classId: string) => {
    try {
      const { data } = await supabase
        .from('class_subjects')
        .select(`
          id,
          coefficient,
          subject:subjects(id, name, code, color)
        `)
        .eq('class_id', classId);

      setClassSubjects(data || []);
    } catch (error) {
      console.error('Error loading class subjects:', error);
    }
  };

  const handleViewClass = async (cls: Class) => {
    setSelectedClass(cls);
    setStudents([]);
    setClassTeachers([]);
    setClassSubjects([]);

    await Promise.all([
      loadClassStudents(cls.id),
      loadClassTeachers(cls.id),
      loadClassSubjects(cls.id)
    ]);
  };

  const handleBack = () => {
    setSelectedClass(null);
    setStudents([]);
  };

  const handleDownloadStudentsList = () => {
    if (!selectedClass || students.length === 0) return;

    const csv = [
      [t('classes.csv.first_name'), t('classes.csv.last_name'), t('classes.csv.email'), t('classes.csv.date_of_birth'), t('classes.csv.gender')].join(','),
      ...students.map(s => [
        s.first_name,
        s.last_name,
        s.email,
        s.date_of_birth ? format(new Date(s.date_of_birth), 'dd/MM/yyyy') : '-',
        s.gender === 'M' ? t('classes.csv.male') : t('classes.csv.female')
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `eleves_${selectedClass.name.replace(/\s+/g, '_')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleEditClass = () => {
    if (!selectedClass) return;
    setEditForm({
      name: selectedClass.name,
      level: selectedClass.level,
      capacity: selectedClass.capacity,
      main_teacher_id: selectedClass.main_teacher_id || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateClass = async () => {
    if (!selectedClass) return;

    try {
      const { error } = await supabase
        .from('classes')
        .update({
          name: editForm.name,
          level: editForm.level,
          capacity: editForm.capacity,
          main_teacher_id: editForm.main_teacher_id || null
        })
        .eq('id', selectedClass.id);

      if (error) throw error;

      alert('Classe modifiée avec succès');
      setShowEditModal(false);
      setSelectedClass({
        ...selectedClass,
        name: editForm.name,
        level: editForm.level,
        capacity: editForm.capacity,
        main_teacher_id: editForm.main_teacher_id || null
      });
      loadClasses();
    } catch (error: any) {
      console.error('Error updating class:', error);
      alert(`Erreur lors de la modification: ${error.message}`);
    }
  };

  const handleDeleteClass = async () => {
    if (!selectedClass) return;
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette classe ? Tous les élèves inscrits seront désinscrits.')) return;

    try {
      const { error } = await supabase
        .from('classes')
        .delete()
        .eq('id', selectedClass.id);

      if (error) throw error;

      alert('Classe supprimée avec succès');
      setSelectedClass(null);
      loadClasses();
    } catch (error: any) {
      console.error('Error deleting class:', error);
      alert(`Erreur lors de la suppression: ${error.message}`);
    }
  };

  const loadAvailableStudents = async () => {
    if (!selectedClass || !activeYear) return;

    try {
      const { data: allStudents } = await supabase
        .from('users')
        .select('id, first_name, last_name, email')
        .eq('school_id', school!.id)
        .eq('role', 'student')
        .order('last_name');

      const enrolledIds = students.map(s => s.id);
      setAvailableStudents((allStudents || []).filter(s => !enrolledIds.includes(s.id)));
    } catch (error) {
      console.error('Error loading available students:', error);
    }
  };

  const handleAddStudent = async (studentId: string) => {
    if (!selectedClass || !activeYear) return;

    try {
      const { error } = await supabase
        .from('class_enrollments')
        .insert({
          student_id: studentId,
          class_id: selectedClass.id,
          school_year_id: activeYear.id
        });

      if (error) throw error;
      await loadClassStudents(selectedClass.id);
      await loadAvailableStudents();
      alert('Élève ajouté avec succès');
    } catch (error: any) {
      console.error('Error adding student:', error);
      alert(`Erreur: ${error.message}`);
    }
  };

  const handleRemoveStudent = async (studentId: string) => {
    if (!selectedClass || !activeYear) return;
    if (!confirm('Êtes-vous sûr de vouloir retirer cet élève de la classe ?')) return;

    try {
      const { error } = await supabase
        .from('class_enrollments')
        .delete()
        .eq('student_id', studentId)
        .eq('class_id', selectedClass.id)
        .eq('school_year_id', activeYear.id);

      if (error) throw error;
      await loadClassStudents(selectedClass.id);
      await loadAvailableStudents();
      alert('Élève retiré avec succès');
    } catch (error: any) {
      console.error('Error removing student:', error);
      alert(`Erreur: ${error.message}`);
    }
  };

  const loadTeachers = async () => {
    try {
      const { data } = await supabase
        .from('users')
        .select('id, first_name, last_name')
        .eq('school_id', school!.id)
        .eq('role', 'teacher')
        .order('last_name');

      setTeachers(data || []);
    } catch (error) {
      console.error('Error loading teachers:', error);
    }
  };

  const loadSchoolYears = async () => {
    if (!school?.id) {
      console.error('School ID is not defined');
      return;
    }

    try {
      console.log('Loading school years for school:', school.id);
      const { data, error } = await supabase.rpc('get_school_years_for_school', {
        p_school_id: school.id
      });

      console.log('School years loaded:', data);
      console.log('Error loading school years:', error);

      setSchoolYears(data || []);
    } catch (error) {
      console.error('Error loading school years:', error);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.school_year_id || !activeYear) {
      alert('Veuillez sélectionner une année scolaire');
      return;
    }

    try {
      const { data: newClass, error: classError } = await supabase
        .from('classes')
        .insert({
          name: createForm.name,
          level: createForm.level,
          capacity: createForm.capacity,
          academic_year: createForm.academic_year,
          school_id: school!.id,
          school_year_id: createForm.school_year_id,
          main_teacher_id: createForm.main_teacher_id || null
        })
        .select()
        .single();

      if (classError) throw classError;

      if (createForm.cycle === 'moyen' && newClass) {
        const { data: defaultSubjects, error: subjectsError } = await supabase
          .from('default_subjects')
          .select('*')
          .eq('school_id', school!.id)
          .eq('is_active', true);

        console.log('Default subjects found:', defaultSubjects?.length || 0);
        console.log('Creating class for level:', createForm.level);

        if (subjectsError) {
          console.error('Error loading default subjects:', subjectsError);
          alert(t('classes.alerts.default_subjects_error'));
        } else if (defaultSubjects && defaultSubjects.length > 0) {
          let subjectsAdded = 0;

          for (const defaultSubject of defaultSubjects) {
            const coefficient = defaultSubject.coefficients?.[createForm.level] || 0;
            console.log(`Matière: ${defaultSubject.name}, Coefficient pour ${createForm.level}: ${coefficient}`);

            if (coefficient > 0) {
              try {
                const { data: existingSubject } = await supabase
                  .from('subjects')
                  .select('id')
                  .eq('school_id', school!.id)
                  .eq('code', defaultSubject.subject_code)
                  .maybeSingle();

                let subjectId = existingSubject?.id;

                if (!subjectId) {
                  const { data: newSubject, error: subjectInsertError } = await supabase
                    .from('subjects')
                    .insert({
                      school_id: school!.id,
                      name: defaultSubject.name,
                      name_ar: defaultSubject.name_ar,
                      code: defaultSubject.subject_code,
                      color: '#2563eb'
                    })
                    .select()
                    .single();

                  if (subjectInsertError) {
                    console.error('Error creating subject:', defaultSubject.name, subjectInsertError);
                    continue;
                  }
                  subjectId = newSubject.id;
                }

                const { error: classSubjectError } = await supabase
                  .from('class_subjects')
                  .insert({
                    class_id: newClass.id,
                    subject_id: subjectId,
                    coefficient: coefficient
                  });

                if (classSubjectError) {
                  console.error('Error adding subject to class:', defaultSubject.name, classSubjectError);
                } else {
                  subjectsAdded++;
                }
              } catch (err) {
                console.error('Error processing subject:', defaultSubject.name, err);
              }
            }
          }

          if (subjectsAdded > 0) {
            alert(t('classes.modal.success_with_subjects', { count: subjectsAdded }));
          } else {
            alert(t('classes.alerts.class_created_no_subjects'));
          }
        } else {
          alert(t('classes.alerts.class_created_no_defaults'));
        }
      } else if (createForm.cycle === 'lycee') {
        alert(t('classes.alerts.class_created_success'));
      }

      setShowCreateModal(false);
      setCreateForm({
        name: '',
        level: '',
        cycle: 'moyen',
        capacity: 30,
        main_teacher_id: '',
        academic_year: '',
        school_year_id: activeYear?.id || ''
      });
      loadClasses();
    } catch (error: any) {
      console.error('Error creating class:', error);
      alert(`Erreur: ${error.message}`);
    }
  };

  if (loading || yearLoading) {
    return <div className="text-xl">{t('common.loading')}</div>;
  }

  if (!activeYear) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
        <p className="text-yellow-800 font-semibold">{t('schoolYear.noActiveYear')}</p>
        <p className="text-yellow-700 mt-2">{t('classes.alerts.activate_school_year')}</p>
      </div>
    );
  }

  if (selectedClass) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBack}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{selectedClass.name}</h1>
              <p className="text-gray-600">{selectedClass.level}</p>
            </div>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={handleEditClass}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Edit2 className="w-5 h-5" />
              <span>{t('common.edit')}</span>
            </button>
            <button
              onClick={handleDeleteClass}
              className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              <Trash2 className="w-5 h-5" />
              <span>{t('common.delete')}</span>
            </button>
            <button
              onClick={handleDownloadStudentsList}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Download className="w-5 h-5" />
              <span>{t('classes.buttons.download_list')}</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="grid grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-600">{t('classes.details.capacity')}</p>
              <p className="text-2xl font-bold text-gray-900">
                {students.length}/{selectedClass.capacity}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">{t('classes.details.academic_year')}</p>
              <p className="text-xl font-semibold text-gray-900">{selectedClass.academic_year}</p>
            </div>
            {selectedClass.main_teacher && (
              <div>
                <p className="text-sm text-gray-600">{t('classes.details.main_teacher')}</p>
                <p className="text-xl font-semibold text-gray-900">
                  {selectedClass.main_teacher.first_name} {selectedClass.main_teacher.last_name}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                <Users className="w-6 h-6" />
                <span>{t('students.title')} ({students.length})</span>
              </h3>
              <button
                onClick={() => {
                  loadAvailableStudents();
                  setShowManageStudentsModal(true);
                }}
                className="px-4 py-2 bg-white text-blue-600 rounded-lg hover:bg-blue-50 font-semibold"
              >
                {t('students.manageStudents') || 'Gérer les élèves'}
              </button>
            </div>
            <div className="p-6">
              {students.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('classes.table.name')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('classes.table.email')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('classes.table.date_of_birth')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('classes.table.gender')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {students.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {student.first_name} {student.last_name}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{student.email}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {student.date_of_birth ? format(new Date(student.date_of_birth), 'dd/MM/yyyy') : '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {student.gender === 'M' ? t('classes.gender.male') : t('classes.gender.female')}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <button
                          onClick={() => handleRemoveStudent(student.id)}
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
              ) : (
                <div className="text-center py-8 text-gray-600">
                  {t('classes.details.no_students_enrolled')}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-green-600 to-green-700 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                <Users className="w-6 h-6" />
                <span>{t('teachers.title')} ({classTeachers.length})</span>
              </h3>
              <button
                onClick={() => setShowManageTeachersModal(true)}
                className="px-4 py-2 bg-white text-green-600 rounded-lg hover:bg-green-50 font-semibold"
              >
                {t('teachers.manageTeachers') || 'Gérer les enseignants'}
              </button>
            </div>
            <div className="p-6">
              {classTeachers.length > 0 ? (
                <div className="space-y-3">
                  {classTeachers.map((assignment) => (
                      <div key={assignment.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <Users className="w-6 h-6 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">
                              {assignment.teacher.first_name} {assignment.teacher.last_name}
                            </p>
                            <p className="text-sm text-gray-600">{assignment.teacher.email}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">{assignment.subject.name}</p>
                          <p className="text-sm text-gray-600">Code: {assignment.subject.code}</p>
                        </div>
                      </div>
                    ))}
                  </div>
              ) : (
                <div className="text-center py-8 text-gray-600">
                  Aucun enseignant assigné à cette classe
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                <BookOpen className="w-6 h-6" />
                <span>{t('subjects.title')} ({classSubjects.length})</span>
              </h3>
              <button
                onClick={async () => {
                  try {
                    const { data: defaultSubjects } = await supabase
                      .from('default_subjects')
                      .select('*')
                      .eq('school_id', school!.id)
                      .eq('is_active', true)
                      .order('name');

                    const { data: existingSubjects } = await supabase
                      .from('subjects')
                      .select('*')
                      .eq('school_id', school!.id)
                      .order('name');

                    const allSubjectsMap = new Map();

                    (existingSubjects || []).forEach(s => {
                      allSubjectsMap.set(s.id, {
                        id: s.id,
                        name: s.name,
                        name_ar: s.name_ar,
                        code: s.code,
                        color: s.color,
                        isDefault: false
                      });
                    });

                    (defaultSubjects || []).forEach(ds => {
                      const existing = (existingSubjects || []).find(s => s.code === ds.subject_code);
                      if (!existing) {
                        allSubjectsMap.set(ds.id, {
                          id: ds.id,
                          name: ds.name,
                          name_ar: ds.name_ar,
                          code: ds.subject_code,
                          color: '#2563eb',
                          isDefault: true
                        });
                      }
                    });

                    const assignedIds = classSubjects.map(cs => cs.subject?.id);
                    const availableList = Array.from(allSubjectsMap.values()).filter(s => !assignedIds.includes(s.id));

                    setAvailableSubjects(availableList);
                  } catch (error) {
                    console.error('Error loading subjects:', error);
                  }
                  setShowManageSubjectsModal(true);
                }}
                className="px-4 py-2 bg-white text-purple-600 rounded-lg hover:bg-purple-50 font-semibold"
              >
                {t('classes.manage_subjects')}
              </button>
            </div>
            <div className="p-6">
              {classSubjects.length > 0 ? (
                  <div className="space-y-3">
                    {classSubjects.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                        <div className="flex items-center space-x-4">
                          <div
                            className="w-12 h-12 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: `${item.subject.color}20` }}
                          >
                            <BookOpen className="w-6 h-6" style={{ color: item.subject.color }} />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{item.subject.name}</p>
                            <p className="text-sm text-gray-600">Code: {item.subject.code}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">{t('grades.coefficient')}</p>
                          <p className="text-2xl font-bold text-gray-900">{item.coefficient}</p>
                        </div>
                      </div>
                    ))}
                  </div>
              ) : (
                <div className="text-center py-8 text-gray-600">
                  Aucune matière assignée à cette classe
                </div>
              )}
            </div>
          </div>
        </div>

        {showEditModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 max-w-md w-full">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900">{t('classes.modal.edit_title') || 'Modifier la classe'}</h3>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nom de la classe</label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Niveau</label>
                  <input
                    type="text"
                    value={editForm.level}
                    onChange={(e) => setEditForm({ ...editForm, level: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Capacité</label>
                  <input
                    type="number"
                    value={editForm.capacity}
                    onChange={(e) => setEditForm({ ...editForm, capacity: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Professeur principal</label>
                  <select
                    value={editForm.main_teacher_id}
                    onChange={(e) => setEditForm({ ...editForm, main_teacher_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Aucun</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.first_name} {teacher.last_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Annuler
                </button>
                <button
                  onClick={handleUpdateClass}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Enregistrer
                </button>
              </div>
            </div>
          </div>
        )}

        {showManageStudentsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900">Ajouter des élèves</h3>
                <button
                  onClick={() => setShowManageStudentsModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {availableStudents.length > 0 ? (
                <div className="space-y-2">
                  {availableStudents.map((student) => (
                    <div key={student.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                      <div>
                        <p className="font-semibold text-gray-900">{student.first_name} {student.last_name}</p>
                        <p className="text-sm text-gray-600">{student.email}</p>
                      </div>
                      <button
                        onClick={() => handleAddStudent(student.id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        Ajouter
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-600 py-8">Tous les élèves sont déjà inscrits dans cette classe</p>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setShowManageStudentsModal(false)}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}

        {showManageTeachersModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 max-w-md w-full">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900">{t('teachers.manageTeachers') || 'Gérer les enseignants'}</h3>
                <button
                  onClick={() => setShowManageTeachersModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <p className="text-gray-600 mb-6">
                {t('classes.teacher_assignment_info')}
              </p>
              <div className="flex justify-end">
                <button
                  onClick={() => setShowManageTeachersModal(false)}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}

        {showManageSubjectsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 max-w-3xl w-full max-h-[80vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900">{t('classes.manage_class_subjects')}</h3>
                <button
                  onClick={() => {
                    setShowManageSubjectsModal(false);
                    setAvailableSubjects([]);
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">Matières actuelles</h4>
                {classSubjects.length > 0 ? (
                  <div className="space-y-2">
                    {classSubjects.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: `${item.subject.color}20` }}
                          >
                            <BookOpen className="w-5 h-5" style={{ color: item.subject.color }} />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{item.subject.name}</p>
                            <p className="text-sm text-gray-600">{t('grades.coefficient')}: {item.coefficient}</p>
                          </div>
                        </div>
                        <button
                          onClick={async () => {
                            if (!confirm('Voulez-vous retirer cette matière de la classe ?')) return;
                            try {
                              const { error } = await supabase
                                .from('class_subjects')
                                .delete()
                                .eq('id', item.id);
                              if (error) throw error;
                              await loadClassSubjects(selectedClass!.id);
                              alert('Matière retirée avec succès');
                            } catch (error: any) {
                              alert(`Erreur: ${error.message}`);
                            }
                          }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 text-center py-4">Aucune matière assignée</p>
                )}
              </div>

              <div className="border-t pt-6">
                <h4 className="font-semibold text-gray-900 mb-3">Ajouter une matière</h4>
                <div className="space-y-2">
                  {availableSubjects.length > 0 ? (
                    availableSubjects.map((subject) => (
                      <div key={subject.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: `${subject.color}20` }}
                          >
                            <BookOpen className="w-5 h-5" style={{ color: subject.color }} />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {i18n.language === 'ar' ? (subject.name_ar || subject.name) : subject.name}
                            </p>
                            <p className="text-sm text-gray-600">Code: {subject.code}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input
                            type="number"
                            placeholder="Coeff."
                            min="1"
                            max="10"
                            id={`coef-${subject.id}`}
                            className="w-20 px-2 py-1 border border-gray-300 rounded"
                          />
                          <button
                            onClick={async () => {
                              const coefInput = document.getElementById(`coef-${subject.id}`) as HTMLInputElement;
                              const coefficient = parseInt(coefInput.value);
                              if (!coefficient || coefficient < 1) {
                                alert('Veuillez entrer un coefficient valide');
                                return;
                              }
                              try {
                                let finalSubjectId = subject.id;

                                if ((subject as any).isDefault) {
                                  const { data: newSubject, error: subjectError } = await supabase
                                    .from('subjects')
                                    .insert({
                                      school_id: school!.id,
                                      name: subject.name,
                                      name_ar: subject.name_ar,
                                      code: subject.code,
                                      color: subject.color || '#2563eb'
                                    })
                                    .select()
                                    .single();

                                  if (subjectError) throw subjectError;
                                  finalSubjectId = newSubject.id;
                                }

                                const { error } = await supabase
                                  .from('class_subjects')
                                  .insert({
                                    class_id: selectedClass!.id,
                                    subject_id: finalSubjectId,
                                    coefficient: coefficient
                                  });
                                if (error) throw error;
                                await loadClassSubjects(selectedClass!.id);
                                setAvailableSubjects(availableSubjects.filter(s => s.id !== subject.id));
                                coefInput.value = '';
                                alert('Matière ajoutée avec succès');
                              } catch (error: any) {
                                alert(`Erreur: ${error.message}`);
                              }
                            }}
                            className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                          >
                            Ajouter
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-600 text-center py-4">
                      {classSubjects.length > 0 ? t('classes.all_subjects_assigned') : t('common.loading')}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => {
                    setShowManageSubjectsModal(false);
                    setAvailableSubjects([]);
                  }}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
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

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold mb-2">{t('classes.title')}</h1>
            <p className="text-xl opacity-90">{t('classes.subtitle')}</p>
          </div>
          <button
            onClick={() => {
              const selectedYearId = activeYear?.id || (schoolYears.length > 0 ? schoolYears[0].id : '');
              const selectedYear = schoolYears.find(y => y.id === selectedYearId);
              setCreateForm({
                name: '',
                level: '',
                cycle: 'moyen',
                capacity: 30,
                main_teacher_id: '',
                academic_year: selectedYear?.name || '',
                school_year_id: selectedYearId
              });
              setShowCreateModal(true);
            }}
            className="flex items-center space-x-2 px-6 py-3 bg-white text-slate-900 rounded-lg hover:bg-gray-100 font-semibold"
          >
            <Plus className="w-5 h-5" />
            <span>{t('classes.createClass')}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.map((cls) => (
          <div key={cls.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{cls.name}</h3>
                <p className="text-sm text-gray-600">{cls.level}</p>
              </div>
              <School className="w-8 h-8 text-blue-600" />
            </div>

            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between">
                <span className="text-gray-600">{t('classes.card.students')}:</span>
                <span className="font-medium">{cls.students?.[0]?.count || 0}/{cls.capacity}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{t('classes.card.year')}:</span>
                <span className="font-medium">{cls.academic_year}</span>
              </div>
              {cls.main_teacher && (
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('classes.card.main_teacher')}:</span>
                  <span className="font-medium">
                    {cls.main_teacher.first_name} {cls.main_teacher.last_name}
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={() => handleViewClass(cls)}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Eye className="w-4 h-4" />
              <span>{t('classes.card.view_students')}</span>
            </button>
          </div>
        ))}
      </div>

      {classes.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <School className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-xl text-gray-600">{t('classes.no_classes')}</p>
          <p className="text-gray-500 mt-2">{t('classes.no_classes_note')}</p>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">{t('classes.modal.create_title')}</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreateClass} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom de la classe</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: 1AM-A"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cycle</label>
                <select
                  value={createForm.cycle}
                  onChange={(e) => setCreateForm({ ...createForm, cycle: e.target.value, level: '' })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="primaire">{t('cycles.primaire')}</option>
                  <option value="moyen">{t('cycles.college')}</option>
                  <option value="lycee">{t('cycles.lycee')}</option>

                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {createForm.cycle === 'moyen'
                    ? t('classes.alerts.subjects_auto_added')
                    : t('classes.alerts.subjects_manual_add')}
                </p> 
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Niveau</label>
                <select
                  value={createForm.level}
                  onChange={(e) => setCreateForm({ ...createForm, level: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Sélectionner un niveau</option>
                  {createForm.cycle === 'primaire' && (
                    PRIMAIRE_LEVELS.map(level => (
                      <option key={level} value={level}>
                        {t(`levels.${level}`)}
                      </option>
                    ))
                  )}
                  
                  {createForm.cycle === 'moyen' && (
                    MOYEN_LEVELS.map(level => (
                      <option key={level} value={level}>
                        {t(`levels.${level}`)}
                      </option>
                    ))
                  )}
                  
                  {createForm.cycle === 'lycee' && (
                    LYCEE_LEVELS.map(level => (
                      <option key={level} value={level}>
                        {t(`levels.${level}`)}
                      </option>
                    ))
                  )}

                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Capacité</label>
                <input
                  type="number"
                  value={createForm.capacity}
                  onChange={(e) => setCreateForm({ ...createForm, capacity: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Enseignant principal</label>
                <select
                  value={createForm.main_teacher_id}
                  onChange={(e) => setCreateForm({ ...createForm, main_teacher_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Aucun</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.first_name} {teacher.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Année scolaire</label>
                {schoolYears.length === 0 ? (
                  <div className="w-full px-4 py-3 border border-yellow-300 bg-yellow-50 rounded-lg text-sm text-yellow-800">
                    Aucune année scolaire disponible. Veuillez d'abord créer une année scolaire.
                  </div>
                ) : (
                  <select
                    value={createForm.school_year_id}
                    onChange={(e) => {
                      const selectedYear = schoolYears.find(y => y.id === e.target.value);
                      setCreateForm({
                        ...createForm,
                        school_year_id: e.target.value,
                        academic_year: selectedYear?.name || ''
                      });
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Sélectionner une année</option>
                    {schoolYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.name} ({new Date(year.start_date).getFullYear()} - {new Date(year.end_date).getFullYear()})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  disabled={schoolYears.length === 0}
                >
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
