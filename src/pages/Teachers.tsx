import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, CreditCard as Edit2, BookOpen, Plus, X, Save, Search, Trash2, Copy, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { hasAdminAccess } from '../lib/impersonation';

interface Teacher {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
}

interface Subject {
  id: string;
  name: string;
  name_ar: string;
  code: string;
}

interface TeacherAssignment {
  id: string;
  subject_id: string;
  class_id: string;
  subject: {
    name: string;
    name_ar: string;
    code: string;
  };
  class: {
    name: string;
  };
}

export default function Teachers() {
  const { t, i18n } = useTranslation();
  const { school, user } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [teacherAssignments, setTeacherAssignments] = useState<TeacherAssignment[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [newAssignment, setNewAssignment] = useState({
    subject_id: '',
    class_id: '',
  });

  const [teacherForm, setTeacherForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: ''
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [teacherStats, setTeacherStats] = useState<{[key: string]: number}>({});
  const [teacherDetails, setTeacherDetails] = useState<{classCount: number; weeklyHours: number} | null>(null);
  const [schoolYears, setSchoolYears] = useState<Array<{ id: string; name: string }>>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [targetYearForDuplication, setTargetYearForDuplication] = useState('');
  const [allAssignments, setAllAssignments] = useState<Array<{teacher_id: string; subject_id: string}>>([]);

  const getSubjectName = (subject: Subject | {name: string; name_ar: string; code: string} | undefined) => {
    if (!subject) return '';
    return i18n.language === 'ar' ? (subject.name_ar || subject.name) : subject.name;
  };

  useEffect(() => {
    if (!yearLoading) {
      if (activeYear) {
        loadData();
      } else {
        setLoading(false);
      }
    }
  }, [activeYear, yearLoading]);

  useEffect(() => {
    if (user) {
      loadSchoolYears();
    }
  }, [user]);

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

  const loadData = async () => {
    if (!activeYear) return;

    try {
      setLoading(true);

      const { data: assignments } = await supabase
        .from('teacher_assignments')
        .select('teacher_id, subject_id, subjects(name, name_ar)')
        .eq('school_year_id', activeYear.id);

      const stats: {[key: string]: number} = {};
      if (assignments) {
        assignments.forEach(assignment => {
          const subjectName = getSubjectName(assignment.subjects) || 'Unknown';
          stats[subjectName] = (stats[subjectName] || 0) + 1;
        });
      }
      setTeacherStats(stats);
      setAllAssignments(assignments || []);

      const [teachersData, subjectsData, classesData] = await Promise.all([
        supabase
          .from('users')
          .select('id, first_name, last_name, email, phone')
          .eq('school_id', school!.id)
          .eq('role', 'teacher')
          .order('last_name'),
        supabase
          .from('subjects')
          .select('id, name, name_ar, code')
          .eq('school_id', school!.id)
          .order('name'),
        supabase
          .from('classes')
          .select('id, name, level')
          .eq('school_id', school!.id)
          .eq('school_year_id', activeYear.id)
          .order('name')
      ]);

      setTeachers(teachersData.data || []);
      setSubjects(subjectsData.data || []);
      setClasses(classesData.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTeacherAssignments = async (teacherId: string) => {
    if (!activeYear) return;

    try {
      const { data, error } = await supabase
        .from('teacher_assignments')
        .select(`
          id, subject_id, class_id,
          subject:subjects(name, name_ar, code),
          class:classes(name)
        `)
        .eq('teacher_id', teacherId)
        .eq('school_year_id', activeYear.id);

      if (error) {
        console.error('Error loading teacher assignments:', error);
        return;
      }

      console.log('Teacher assignments loaded:', data);
      setTeacherAssignments(data || []);

      const uniqueClassIds = [...new Set(data?.map(a => a.class_id) || [])];

      const { data: schedules, error: schedError } = await supabase
        .from('schedules')
        .select('day_of_week, start_time, end_time')
        .eq('teacher_id', teacherId)
        .eq('school_year_id', activeYear.id);

      console.log('Schedules loaded:', schedules);
      console.log('Schedule error:', schedError);

      const totalHours = schedules?.reduce((sum, s) => {
        if (!s.start_time || !s.end_time) return sum;

        const [startHours, startMinutes] = s.start_time.split(':').map(Number);
        const [endHours, endMinutes] = s.end_time.split(':').map(Number);

        const startInMinutes = startHours * 60 + startMinutes;
        const endInMinutes = endHours * 60 + endMinutes;
        const durationInHours = (endInMinutes - startInMinutes) / 60;

        return sum + durationInHours;
      }, 0) || 0;

      console.log('Total hours calculated:', totalHours);

      setTeacherDetails({
        classCount: uniqueClassIds.length,
        weeklyHours: totalHours
      });
    } catch (error) {
      console.error('Error loading teacher assignments:', error);
    }
  };

  const handleSelectTeacher = async (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    setTeacherForm({
      first_name: teacher.first_name,
      last_name: teacher.last_name,
      email: teacher.email || '',
      phone: teacher.phone || '',
      username: '',
      password: ''
    });
    await loadTeacherAssignments(teacher.id);
    setShowModal(true);
  };

  const handleEditTeacher = () => {
    setShowModal(false);
    setShowEditModal(true);
  };

  const handleUpdateTeacher = async () => {
    if (!selectedTeacher) return;

    try {
      const { error } = await supabase
        .from('users')
        .update({
          first_name: teacherForm.first_name,
          last_name: teacherForm.last_name,
          email: teacherForm.email,
          phone: teacherForm.phone
        })
        .eq('id', selectedTeacher.id);

      if (error) throw error;

      alert('Enseignant modifié avec succès');
      setShowEditModal(false);
      loadData();
    } catch (error: any) {
      console.error('Error updating teacher:', error);
      alert(`Erreur lors de la modification: ${error.message}`);
    }
  };

  const handleDeleteTeacher = async () => {
    if (!selectedTeacher) return;
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet enseignant ?')) return;

    try {
      await supabase
        .from('teacher_assignments')
        .delete()
        .eq('teacher_id', selectedTeacher.id);

      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', selectedTeacher.id);

      if (error) throw error;

      alert('Enseignant supprimé avec succès');
      setShowModal(false);
      setSelectedTeacher(null);
      loadData();
    } catch (error: any) {
      console.error('Error deleting teacher:', error);
      alert(`Erreur lors de la suppression: ${error.message}`);
    }
  };

  const handleDuplicateTeacher = async () => {
    if (!selectedTeacher || !targetYearForDuplication || !activeYear) return;

    try {
      const assignments = teacherAssignments;

      for (const assignment of assignments) {
        await supabase
          .from('teacher_assignments')
          .insert({
            teacher_id: selectedTeacher.id,
            subject_id: assignment.subject_id,
            class_id: assignment.class_id,
            school_year_id: targetYearForDuplication,
            weekly_hours: assignment.weekly_hours || 0
          });
      }

      alert('Enseignant dupliqué avec succès');
      setShowDuplicateModal(false);
      setTargetYearForDuplication('');
    } catch (error: any) {
      console.error('Error duplicating teacher:', error);
      alert(`Erreur lors de la duplication: ${error.message}`);
    }
  };

  const handleAddAssignment = async () => {
    if (!selectedTeacher || !newAssignment.subject_id || !newAssignment.class_id || !activeYear) return;

    try {
      const { error } = await supabase
        .from('teacher_assignments')
        .insert({
          teacher_id: selectedTeacher.id,
          subject_id: newAssignment.subject_id,
          class_id: newAssignment.class_id,
          school_year_id: activeYear.id,
        });

      if (error) throw error;

      setNewAssignment({ subject_id: '', class_id: '' });
      await loadTeacherAssignments(selectedTeacher.id);
    } catch (error) {
      console.error('Error adding assignment:', error);
      alert(t('teachers.alerts.error_adding_assignment'));
    }
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    if (!confirm(t('teachers.confirm.remove_assignment'))) return;

    try {
      const { error } = await supabase
        .from('teacher_assignments')
        .delete()
        .eq('id', assignmentId);

      if (error) throw error;

      if (selectedTeacher) {
        await loadTeacherAssignments(selectedTeacher.id);
      }
    } catch (error) {
      console.error('Error removing assignment:', error);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedTeacher(null);
    setTeacherAssignments([]);
    setNewAssignment({ subject_id: '', class_id: '' });
  };

  const handleCreateTeacher = async () => {
    if (!teacherForm.first_name || !teacherForm.last_name) {
      alert('Veuillez remplir tous les champs obligatoires (prénom, nom)');
      return;
    }

    try {
      setCreating(true);

      const { data, error } = await supabase.rpc('create_teacher_with_auth', {
        p_school_id: school!.id,
        p_first_name: teacherForm.first_name,
        p_last_name: teacherForm.last_name,
        p_email: teacherForm.email || null,
        p_phone: teacherForm.phone || null
      });

      if (error) throw error;

      const result = data as { id: string; username: string; temporary_password: string; email: string };

      if (teacherForm.email && teacherForm.email.trim() !== '') {
        supabase.functions.invoke('send-teacher-credentials', {
          body: {
            teacherEmail: teacherForm.email,
            teacherName: `${teacherForm.first_name} ${teacherForm.last_name}`,
            username: result.username,
            password: result.temporary_password,
            schoolName: school?.name || "EduNote"
          }
        }).catch(e => console.log("Email non envoyé", e));
      }

      alert(t('teachers.alerts.credentials_generated', {
        username: result.username,
        password: result.temporary_password,
        email: result.email
      }));

      setShowCreateModal(false);
      setTeacherForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: ''
      });
      loadData();
    } catch (error: any) {
      console.error('Error creating teacher:', error);
      alert(`Erreur lors de la création: ${error.message}`);
    } finally {
      setCreating(false);
    }
  };

  if (loading || yearLoading) {
    return <div className="text-xl">{t('common.loading')}</div>;
  }

  if (!activeYear) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
        <Clock className="h-16 w-16 text-yellow-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('schoolYear.noActiveYear')}</h2>
        <p className="text-gray-600 mb-4">{t('schoolYear.pleaseCreateYear')}</p>
        {hasAdminAccess(user) && (
          <button
            onClick={() => window.location.href = '/school-years'}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            {t('schoolYear.manageYears')}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold mb-2">{t('teachers.title')}</h1>
            <p className="text-xl opacity-90">{t('teachers.subtitle')}</p>
          </div>
          {hasAdminAccess(user) && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center space-x-2 px-6 py-3 bg-white text-slate-800 rounded-lg hover:bg-slate-100 font-bold"
            >
              <Plus className="w-5 h-5" />
              <span>{t('teachers.modal.create_title')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder={t('teachers.search_teacher')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">{t('teachers.all_subjects')}</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {getSubjectName(subject)}
              </option>
            ))}
          </select>
        </div>

        {Object.keys(teacherStats).length > 0 && (
          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">{t('teachers.subject_statistics')}</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(teacherStats).map(([subject, count]) => (
                <div key={subject} className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-600 truncate">{subject}</p>
                  <p className="text-2xl font-bold text-slate-900">{count}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {teachers.length > 0 ? (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('teachers.table.name')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('teachers.table.email')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('teachers.table.phone')}</th>
                {hasAdminAccess(user) && (
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('teachers.table.actions')}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {teachers
                .filter(teacher => {
                  const matchesSearch = searchTerm === '' ||
                    teacher.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    teacher.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    teacher.email.toLowerCase().includes(searchTerm.toLowerCase());

                  if (!subjectFilter) return matchesSearch;

                  const hasSubject = allAssignments.some(
                    assignment => assignment.teacher_id === teacher.id && assignment.subject_id === subjectFilter
                  );
                  return matchesSearch && hasSubject;
                })
                .map((teacher) => (
                <tr key={teacher.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {hasAdminAccess(user) ? (
                      <button
                        onClick={() => handleSelectTeacher(teacher)}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        {teacher.first_name} {teacher.last_name}
                      </button>
                    ) : (
                      <span>{teacher.first_name} {teacher.last_name}</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{teacher.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{teacher.phone || '-'}</td>
                  {hasAdminAccess(user) && (
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleSelectTeacher(teacher)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-xl text-gray-600">{t('teachers.no_teachers')}</p>
        </div>
      )}

      {showModal && selectedTeacher && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">
                {selectedTeacher.first_name} {selectedTeacher.last_name}
              </h3>
              <button
                onClick={handleCloseModal}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-6">
              <p className="text-sm text-gray-600">{t('teachers.modal.email')}: {selectedTeacher.email}</p>
              {selectedTeacher.phone && (
                <p className="text-sm text-gray-600">{t('teachers.modal.phone')}: {selectedTeacher.phone}</p>
              )}
            </div>

            {teacherDetails && (
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="flex items-center space-x-2">
                    <BookOpen className="w-5 h-5 text-blue-600" />
                    <span className="text-sm text-blue-800 font-medium">{t('teachers.details.number_of_classes')}</span>
                  </div>
                  <p className="text-3xl font-bold text-blue-900 mt-2">{teacherDetails.classCount}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-5 h-5 text-green-600" />
                    <span className="text-sm text-green-800 font-medium">{t('teachers.details.hours_per_week')}</span>
                  </div>
                  <p className="text-3xl font-bold text-green-900 mt-2">{teacherDetails.weeklyHours}h</p>
                </div>
              </div>
            )}

            <div className="flex space-x-2 mb-6">
              <button
                onClick={handleEditTeacher}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Edit2 className="w-4 h-4" />
                <span>{t('teachers.details.edit')}</span>
              </button>
              <button
                onClick={() => setShowDuplicateModal(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Copy className="w-4 h-4" />
                <span>{t('teachers.details.duplicate')}</span>
              </button>
              <button
                onClick={handleDeleteTeacher}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t('teachers.details.delete')}</span>
              </button>
            </div>

            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h4 className="font-medium text-gray-900 mb-3">{t('teachers.modal.add_assignment')}</h4>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newAssignment.subject_id}
                  onChange={(e) => setNewAssignment({ ...newAssignment, subject_id: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t('teachers.modal.select_subject')}</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {getSubjectName(subject)}
                    </option>
                  ))}
                </select>
                <select
                  value={newAssignment.class_id}
                  onChange={(e) => setNewAssignment({ ...newAssignment, class_id: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t('teachers.modal.select_class')}</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleAddAssignment}
                  disabled={!newAssignment.subject_id || !newAssignment.class_id}
                  className="col-span-2 flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-5 h-5" />
                  <span>{t('teachers.modal.add')}</span>
                </button>
              </div>
            </div>

            <div>
              <h4 className="font-medium text-gray-900 mb-3">{t('teachers.modal.current_assignments')}</h4>
              <div className="space-y-2">
                {teacherAssignments.map((assignment) => (
                  <div key={assignment.id} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div>
                        <p className="font-medium text-gray-900">{getSubjectName(assignment.subject)}</p>
                        <p className="text-sm text-gray-600">{t('teachers.modal.code')}: {assignment.subject.code}</p>
                      </div>
                      <div className="h-8 w-px bg-gray-300"></div>
                      <div>
                        <p className="font-medium text-gray-900">{assignment.class.name}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveAssignment(assignment.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ))}
                {teacherAssignments.length === 0 && (
                  <p className="text-gray-600 text-center py-4">{t('teachers.modal.no_assignments')}</p>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={handleCloseModal}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                {t('teachers.modal.close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">Créer un enseignant</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prénom *</label>
                <input
                  type="text"
                  value={teacherForm.first_name}
                  onChange={(e) => setTeacherForm({ ...teacherForm, first_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Prénom"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                <input
                  type="text"
                  value={teacherForm.last_name}
                  onChange={(e) => setTeacherForm({ ...teacherForm, last_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Nom"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={teacherForm.email}
                  onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="email@exemple.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                <input
                  type="tel"
                  value={teacherForm.phone}
                  onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="0123456789"
                />
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-800">
                <strong>Note :</strong> Le nom d'utilisateur et le mot de passe seront générés automatiquement et envoyés à l'adresse email de l'enseignant.
              </p>
            </div>

            <div className="hidden">
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Annuler
              </button>
              <button
                onClick={handleCreateTeacher}
                disabled={creating}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {creating ? 'Création...' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && selectedTeacher && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">{t('teachers.modal.edit_title')}</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prénom</label>
                <input
                  type="text"
                  value={teacherForm.first_name}
                  onChange={(e) => setTeacherForm({ ...teacherForm, first_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                <input
                  type="text"
                  value={teacherForm.last_name}
                  onChange={(e) => setTeacherForm({ ...teacherForm, last_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={teacherForm.email}
                  onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                <input
                  type="tel"
                  value={teacherForm.phone}
                  onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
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
                onClick={handleUpdateTeacher}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {showDuplicateModal && selectedTeacher && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">{t('teachers.details.duplicate_title')}</h3>
              <button
                onClick={() => setShowDuplicateModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <p className="text-sm text-gray-600 mb-4">
              {t('teachers.details.duplicate_description')} {selectedTeacher.first_name} {selectedTeacher.last_name}.
            </p>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Année scolaire cible</label>
              <select
                value={targetYearForDuplication}
                onChange={(e) => setTargetYearForDuplication(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Sélectionnez une année</option>
                {schoolYears
                  .filter(year => year.id !== activeYear?.id)
                  .map((year) => (
                    <option key={year.id} value={year.id}>
                      {year.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDuplicateModal(false)}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Annuler
              </button>
              <button
                onClick={handleDuplicateTeacher}
                disabled={!targetYearForDuplication}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {t('teachers.details.duplicate')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
