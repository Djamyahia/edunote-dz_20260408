import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Plus, Edit2, Trash2, Save, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { useParent } from '../contexts/ParentContext';
import { hasAdminAccess } from '../lib/impersonation';


interface Class {
  id: string;
  name: string;
  level: string;
}

interface Subject {
  id: string;
  name: string;
  name_ar: string;
  code: string;
}

interface Teacher {
  id: string;
  first_name: string;
  last_name: string;
}

interface ScheduleSlot {
  id?: string;
  class_id: string;
  subject_id: string;
  teacher_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  subject?: Subject;
  teacher?: Teacher;
  class?: Class;
}

interface DayConfig {
  value: string;
  index: number;
}

const TIME_SLOTS = [
  '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'
];

const ALL_DAYS = [
  { value: 'sunday', index: 0 },
  { value: 'monday', index: 1 },
  { value: 'tuesday', index: 2 },
  { value: 'wednesday', index: 3 },
  { value: 'thursday', index: 4 },
  { value: 'friday', index: 5 },
  { value: 'saturday', index: 6 }
];

export default function Schedule() {
  const { t, i18n } = useTranslation();
  const { school, user } = useAuth();
  const { activeYear } = useSchoolYear();
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [schedule, setSchedule] = useState<ScheduleSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ScheduleSlot | null>(null);
  const [schoolDays, setSchoolDays] = useState<typeof ALL_DAYS>([]);
  const [weekStartDay, setWeekStartDay] = useState<string>('sunday');
  const { selectedChild } = useParent();

  const [slotForm, setSlotForm] = useState({
    subject_id: '',
    teacher_id: '',
    day_of_week: 0,
    start_time: '08:00',
    end_time: '09:00',
  });

  const getSubjectName = (subject: Subject | undefined) => {
    if (!subject) return '';
    return i18n.language === 'ar' ? (subject.name_ar || subject.name) : subject.name;
  };

  useEffect(() => {
    if (school) {
      loadSchoolConfig();
    }
  }, [school]);

  useEffect(() => {
    if (activeYear) {
      loadData();
    }
  }, [activeYear]);

  useEffect(() => {
  if (!activeYear) return;

  if (user?.role === 'student') {
    loadStudentClass();
  } else if (user?.role === 'parent') {
    loadParentChildClass();
  } else if (user?.role === 'teacher') {
    loadTeacherSchedule();
  }
}, [user, activeYear, selectedChild]);


  useEffect(() => {
    if (selectedClass && user?.role !== 'teacher' && activeYear) {
      loadSchedule();
    }
  }, [selectedClass, activeYear]);

  const loadStudentClass = async () => {
    if (!activeYear) return;

    try {
      const { data } = await supabase
        .from('class_enrollments')
        .select('class_id')
        .eq('student_id', user!.id)
        .eq('school_year_id', activeYear.id)
        .maybeSingle();

      if (data?.class_id) {
        setSelectedClass(data.class_id);
      }
    } catch (error) {
      console.error('Error loading student class:', error);
    }
  };

  const loadParentChildClass = async () => {
  if (!activeYear || !selectedChild?.id) return;

  try {
    const { data } = await supabase
      .from('class_enrollments')
      .select('class_id')
      .eq('student_id', selectedChild.id)
      .eq('school_year_id', activeYear.id)
      .maybeSingle();

    if (data?.class_id) {
      setSelectedClass(data.class_id);
    }
  } catch (error) {
    console.error('Error loading parent child class:', error);
  }
};


  const loadTeacherSchedule = async () => {
    if (!activeYear) return;

    try {
      setLoading(true);
      const { data } = await supabase
        .from('schedules')
        .select(`
          id, class_id, subject_id, teacher_id, day_of_week, start_time, end_time,
          subject:subjects(id, name, code),
          class:classes(id, name, level)
        `)
        .eq('teacher_id', user!.id)
        .eq('school_year_id', activeYear.id)
        .order('day_of_week')
        .order('start_time');

      setSchedule(data || []);
      if (data && data.length > 0) {
        setSelectedClass('teacher');
      }
    } catch (error) {
      console.error('Error loading teacher schedule:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSchoolConfig = async () => {
    if (!school) return;

    try {
      const { data, error } = await supabase
        .from('schools')
        .select('week_start_day, weekend_days')
        .eq('id', school.id)
        .single();

      if (error) throw error;

      const weekStart = data?.week_start_day || 'sunday';
      const weekendDays = data?.weekend_days || ['friday', 'saturday'];

      setWeekStartDay(weekStart);

      const workDays = ALL_DAYS.filter(day => !weekendDays.includes(day.value));

      const startIndex = ALL_DAYS.findIndex(d => d.value === weekStart);
      const reorderedDays = [
        ...workDays.filter(d => d.index >= startIndex),
        ...workDays.filter(d => d.index < startIndex)
      ];

      setSchoolDays(reorderedDays);
    } catch (error) {
      console.error('Error loading school config:', error);
      setSchoolDays(ALL_DAYS);
    }
  };

  const loadData = async () => {
    if (!activeYear) return;

    try {
      const [classesData, subjectsData, teachersData] = await Promise.all([
        supabase
          .from('classes')
          .select('id, name, level')
          .eq('school_id', school!.id)
          .eq('school_year_id', activeYear.id)
          .order('name'),
        supabase
          .from('subjects')
          .select('id, name, name_ar, code')
          .eq('school_id', school!.id)
          .order('name'),
        supabase
          .from('users')
          .select('id, first_name, last_name')
          .eq('school_id', school!.id)
          .eq('role', 'teacher')
          .order('last_name')
      ]);

      setClasses(classesData.data || []);
      setSubjects(subjectsData.data || []);
      setTeachers(teachersData.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const loadSchedule = async () => {
    if (!activeYear) return;

    try {
      setLoading(true);
      const { data } = await supabase
        .from('schedules')
        .select(`
          id, class_id, subject_id, teacher_id, day_of_week, start_time, end_time,
          subject:subjects(id, name, name_ar, code),
          teacher:users!schedules_teacher_id_fkey(id, first_name, last_name)
        `)
        .eq('class_id', selectedClass)
        .eq('school_year_id', activeYear.id)
        .order('day_of_week')
        .order('start_time');

      setSchedule(data || []);
    } catch (error) {
      console.error('Error loading schedule:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (dayOfWeek: number, startTime: string) => {
    setEditingSlot(null);
    setSlotForm({
      subject_id: '',
      teacher_id: '',
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: getNextTimeSlot(startTime),
    });
    setShowModal(true);
  };

  const handleEditSlot = (slot: ScheduleSlot) => {
    setEditingSlot(slot);
    setSlotForm({
      subject_id: slot.subject_id,
      teacher_id: slot.teacher_id,
      day_of_week: slot.day_of_week,
      start_time: slot.start_time,
      end_time: slot.end_time,
    });
    setShowModal(true);
  };

  const handleSaveSlot = async () => {
    if (!selectedClass || !slotForm.subject_id || !slotForm.teacher_id || !activeYear) return;

    try {
      if (editingSlot) {
        const { error } = await supabase
          .from('schedules')
          .update({
            subject_id: slotForm.subject_id,
            teacher_id: slotForm.teacher_id,
            day_of_week: slotForm.day_of_week,
            start_time: slotForm.start_time,
            end_time: slotForm.end_time,
          })
          .eq('id', editingSlot.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('schedules')
          .insert({
            class_id: selectedClass,
            subject_id: slotForm.subject_id,
            teacher_id: slotForm.teacher_id,
            day_of_week: slotForm.day_of_week,
            start_time: slotForm.start_time,
            end_time: slotForm.end_time,
            school_year_id: activeYear.id,
          });

        if (error) throw error;
      }

      setShowModal(false);
      setEditingSlot(null);
      loadSchedule();
    } catch (error) {
      console.error('Error saving slot:', error);
      alert(t('schedule.saveError'));
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    if (!confirm(t('schedule.deleteConfirm'))) return;

    try {
      const { error } = await supabase
        .from('schedules')
        .delete()
        .eq('id', slotId);

      if (error) throw error;
      loadSchedule();
    } catch (error) {
      console.error('Error deleting slot:', error);
    }
  };

  const getNextTimeSlot = (time: string): string => {
    const idx = TIME_SLOTS.indexOf(time);
    return idx < TIME_SLOTS.length - 1 ? TIME_SLOTS[idx + 1] : TIME_SLOTS[idx];
  };

  const getSlotForDayAndTime = (day: number, time: string): ScheduleSlot | undefined => {
    return schedule.find(s =>
      s.day_of_week === day &&
      s.start_time.substring(0, 5) === time
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <h1 className="text-4xl font-bold mb-2">{t('schedule.title')}</h1>
        <p className="text-xl opacity-90">{t('schedule.subtitle')}</p>
      </div>

      {hasAdminAccess(user) && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('schedule.class')}</label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full md:w-96 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">{t('schedule.selectClass')}</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name} - {cls.level}
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedClass && !loading && schoolDays.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6 overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="border border-gray-300 bg-gray-50 p-2 text-sm font-medium text-gray-700 w-24">
                  {t('schedule.time')}
                </th>
                {schoolDays.map((day) => (
                  <th key={day.index} className="border border-gray-300 bg-gray-50 p-2 text-sm font-medium text-gray-700">
                    {t(`schedule.days.${day.value}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TIME_SLOTS.map((time) => (
                <tr key={time}>
                  <td className="border border-gray-300 bg-gray-50 p-2 text-sm font-medium text-gray-700 text-center">
                    {time}
                  </td>
                  {schoolDays.map((day) => {
                    const slot = getSlotForDayAndTime(day.index, time);

                    return (
                      <td key={day.index} className="border border-gray-300 p-1 align-top">
                        {slot ? (
                          <div className="bg-blue-50 border border-blue-200 rounded p-2 min-h-[80px] group relative">
                            <div className="text-sm font-medium text-blue-900 mb-1">
                              {getSubjectName(slot.subject)}
                            </div>
                            <div className="text-xs text-blue-700">
                              {user?.role === 'teacher' ? (
                                <span>{slot.class?.name}</span>
                              ) : (
                                <span>{slot.teacher?.first_name} {slot.teacher?.last_name}</span>
                              )}
                            </div>
                            <div className="text-xs text-blue-600 mt-1">
                              {slot.start_time} - {slot.end_time}
                            </div>
                            {hasAdminAccess(user) && (
                              <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1">
                                <button
                                  onClick={() => handleEditSlot(slot)}
                                  className="p-1 bg-white rounded hover:bg-blue-100"
                                >
                                  <Edit2 className="w-3 h-3 text-blue-600" />
                                </button>
                                <button
                                  onClick={() => handleDeleteSlot(slot.id!)}
                                  className="p-1 bg-white rounded hover:bg-red-100"
                                >
                                  <Trash2 className="w-3 h-3 text-red-600" />
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          hasAdminAccess(user) && (
                            <button
                              onClick={() => handleOpenModal(day.index, time)}
                              className="w-full h-full min-h-[80px] flex items-center justify-center hover:bg-gray-50 rounded group"
                            >
                              <Plus className="w-5 h-5 text-gray-400 group-hover:text-blue-600" />
                            </button>
                          )
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!selectedClass && (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-xl text-gray-600">{t('schedule.selectClassPrompt')}</p>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">
                {editingSlot ? t('schedule.editSlot') : t('schedule.addSlot')}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('schedule.subject')}</label>
                <select
                  value={slotForm.subject_id}
                  onChange={(e) => setSlotForm({ ...slotForm, subject_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t('schedule.selectSubject')}</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {getSubjectName(subject)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('schedule.teacher')}</label>
                <select
                  value={slotForm.teacher_id}
                  onChange={(e) => setSlotForm({ ...slotForm, teacher_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t('schedule.selectTeacher')}</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.first_name} {teacher.last_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('schedule.day')}</label>
                <select
                  value={slotForm.day_of_week}
                  onChange={(e) => setSlotForm({ ...slotForm, day_of_week: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {schoolDays.map((day) => (
                    <option key={day.index} value={day.index}>{t(`schedule.days.${day.value}`)}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('schedule.startTime')}</label>
                  <select
                    value={slotForm.start_time}
                    onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    {TIME_SLOTS.map((time) => (
                      <option key={time} value={time}>{time}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('schedule.endTime')}</label>
                  <select
                    value={slotForm.end_time}
                    onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    {TIME_SLOTS.map((time) => (
                      <option key={time} value={time}>{time}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <button
                  onClick={handleSaveSlot}
                  disabled={!slotForm.subject_id || !slotForm.teacher_id}
                  className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  <Save className="w-5 h-5" />
                  <span>{t('schedule.save')}</span>
                </button>
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  {t('schedule.cancel')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
