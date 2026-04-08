import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ClipboardList, Check, X, Save, Calendar as CalendarIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';

interface Class {
  id: string;
  name: string;
  level: string;
}

interface Student {
  id: string;
  first_name: string;
  last_name: string;
}

interface AttendanceRecord {
  student_id: string;
  status: 'present' | 'absent' | 'late';
  start_time?: string;
  end_time?: string;
}

export default function Attendance() {
  const { t } = useTranslation();
  const { school, user } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [attendanceRecords, setAttendanceRecords] = useState<Map<string, AttendanceRecord>>(new Map());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:00');

  useEffect(() => {
    if (activeYear) {
      loadClasses();
    }
  }, [activeYear]);

  useEffect(() => {
    if (selectedClass) {
      loadClassStudents();
      loadExistingAttendance();
    }
  }, [selectedClass, selectedDate]);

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

  const loadClassStudents = async () => {
    if (!activeYear) return;

    try {
      setLoading(true);
      const { data } = await supabase
        .from('class_enrollments')
        .select(`
          student_id,
          student:students!class_enrollments_student_id_fkey(
            id,
            user:users!students_id_fkey(first_name, last_name)
          )
        `)
        .eq('class_id', selectedClass)
        .eq('school_year_id', activeYear.id);

      const studentsList = data?.map((enrollment: any) => ({
        id: enrollment.student.id,
        first_name: enrollment.student.user.first_name,
        last_name: enrollment.student.user.last_name
      })) || [];
      setStudents(studentsList);

      const initialRecords = new Map();
      studentsList.forEach((student: Student) => {
        initialRecords.set(student.id, {
          student_id: student.id,
          status: 'present'
        });
      });
      setAttendanceRecords(initialRecords);
    } catch (error) {
      console.error('Error loading students:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadExistingAttendance = async () => {
    if (!activeYear) return;

    try {
      const { data } = await supabase
        .from('attendances')
        .select('student_id, status, start_time, end_time')
        .eq('class_id', selectedClass)
        .eq('date', selectedDate)
        .eq('school_year_id', activeYear.id)
        .eq('start_time', startTime)
        .eq('end_time', endTime);


      if (data && data.length > 0) {
        const existingRecords = new Map(attendanceRecords);
        data.forEach((record: any) => {
          existingRecords.set(record.student_id, {
            student_id: record.student_id,
            status: record.status,
            start_time: record.start_time,
            end_time: record.end_time,
          });
        });
        setAttendanceRecords(existingRecords);
      }
    } catch (error) {
      console.error('Error loading existing attendance:', error);
    }
  };

  const handleStatusChange = (studentId: string, status: 'present' | 'absent' | 'late') => {
    const newRecords = new Map(attendanceRecords);
    newRecords.set(studentId, {
      student_id: studentId,
      status
    });
    setAttendanceRecords(newRecords);
  };

  const handleSaveAttendance = async () => {
    if (!selectedClass || !activeYear) return;

    try {
      setSaving(true);

      const { data: existing } = await supabase
        .from('attendances')
        .select('id, student_id')
        .eq('class_id', selectedClass)
        .eq('date', selectedDate)
        .eq('school_year_id', activeYear.id)
        .eq('start_time', startTime)
        .eq('end_time', endTime);


      const existingMap = new Map(existing?.map(e => [e.student_id, e.id]));

      const updates = [];
      const inserts = [];

      attendanceRecords.forEach((record) => {
        if (existingMap.has(record.student_id)) {
          updates.push({
            id: existingMap.get(record.student_id),
            status: record.status,
            teacher_id: user!.id,
            start_time: startTime,
            end_time: endTime,
            period: `${startTime} - ${endTime}`,
          });

        } else {
          inserts.push({
            student_id: record.student_id,
            class_id: selectedClass,
            date: selectedDate,
            status: record.status,
            teacher_id: user!.id,
            school_year_id: activeYear.id,
            period: `${startTime} - ${endTime}`,
            start_time: startTime,
            end_time: endTime,
          });
        }
      });

      if (updates.length > 0) {
        for (const update of updates) {
          await supabase
            .from('attendances')
            .update({
              status: update.status,
              teacher_id: update.teacher_id,
              start_time: update.start_time,
              end_time: update.end_time,
              period: update.period,
            })
            .eq('id', update.id);
        }

      }

      if (inserts.length > 0) {
        await supabase
          .from('attendances')
          .insert(inserts);
      }

      alert(t('attendance.saveSuccess'));
    } catch (error) {
      console.error('Error saving attendance:', error);
      alert(t('attendance.saveError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center space-x-3 mb-2">
          <ClipboardList className="w-10 h-10" />
          <h1 className="text-4xl font-bold">{t('attendance.title')}</h1>
        </div>
        <p className="text-xl opacity-90">{t('attendance.subtitle')}</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">{t('attendance.class')}</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">{t('attendance.selectClass')}</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} - {cls.level}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">{t('attendance.date')}</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">{t('attendance.startTime')}</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">{t('attendance.endTime')}</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {selectedClass && !loading && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              {t('attendance.studentList', { count: students.length })}
            </h2>
            <button
              onClick={handleSaveAttendance}
              disabled={saving}
              className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              <span>{saving ? t('attendance.saving') : t('attendance.save')}</span>
            </button>
          </div>

          <div className="space-y-2">
            {students.map((student) => {
              const record = attendanceRecords.get(student.id);
              const status = record?.status || 'present';

              return (
                <div key={student.id} className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="font-semibold text-slate-900">
                    {student.first_name} {student.last_name}
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleStatusChange(student.id, 'present')}
                      className={`flex items-center space-x-1 px-4 py-2 rounded-lg border-2 transition-colors font-bold ${
                        status === 'present'
                          ? 'border-green-600 bg-green-50 text-green-700'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>{t('attendance.present')}</span>
                    </button>
                    <button
                      onClick={() => handleStatusChange(student.id, 'late')}
                      className={`flex items-center space-x-1 px-4 py-2 rounded-lg border-2 transition-colors font-bold ${
                        status === 'late'
                          ? 'border-orange-600 bg-orange-50 text-orange-700'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CalendarIcon className="w-4 h-4" />
                      <span>{t('attendance.late')}</span>
                    </button>
                    <button
                      onClick={() => handleStatusChange(student.id, 'absent')}
                      className={`flex items-center space-x-1 px-4 py-2 rounded-lg border-2 transition-colors ${
                        status === 'absent'
                          ? 'border-red-600 bg-red-50 text-red-700'
                          : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <X className="w-4 h-4" />
                      <span>{t('attendance.absent')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {students.length === 0 && (
            <div className="text-center py-8 text-gray-600">
              {t('attendance.noStudents')}
            </div>
          )}
        </div>
      )}

      {!selectedClass && (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <ClipboardList className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-xl text-gray-600">{t('attendance.selectClassPrompt')}</p>
        </div>
      )}

      {loading && (
        <div className="text-center py-8">
          <p className="text-xl text-gray-600">{t('attendance.loading')}</p>
        </div>
      )}
    </div>
  );
}
