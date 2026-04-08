import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Calendar } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useParent } from '../contexts/ParentContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';

interface Assignment {
  id: string;
  title: string;
  description: string;
  due_date: string;
  max_points: number;
  subject: {
    name: string;
    color: string;
  };
  submission: {
    id: string;
    status: string;
    submitted_at: string;
  } | null;
}

export default function Homework() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { selectedChild } = useParent();
  const { activeYear } = useSchoolYear();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHomework();
  }, [selectedChild, activeYear]);

  const loadHomework = async () => {
    try {
      setLoading(true);
      const studentId = user?.role === 'student' ? user.id : selectedChild?.id;

      if (!studentId || !activeYear) return;

      const { data: studentData } = await supabase
        .from('students')
        .select('class_id')
        .eq('id', studentId)
        .maybeSingle();

      if (!studentData?.class_id) return;

      const { data } = await supabase
        .from('assignment_classes')
        .select(`
          assignment:assignments!inner(
            id,
            title,
            description,
            due_date,
            max_points,
            school_year_id,
            subject:subjects(name, color),
            submissions:assignment_submissions(id, status, submitted_at, student_id)
          )
        `)
        .eq('class_id', studentData.class_id)
        .eq('assignment.school_year_id', activeYear.id)
        .gte('assignment.due_date', new Date().toISOString());

      const assignmentsList = data
        ?.map((ac: any) => ac.assignment)
        .filter((a: any) => a !== null)
        .map((a: any) => ({
          ...a,
          submission: a.submissions?.find((s: any) => s.student_id === studentId) || null
        })) || [];

      setAssignments(assignmentsList);
    } catch (error) {
      console.error('Error loading homework:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-xl text-slate-600">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center space-x-3 mb-2">
          <BookOpen className="w-10 h-10" />
          <h1 className="text-4xl font-bold">{t('assignments.title')}</h1>
        </div>
        <p className="text-xl opacity-90">{t('homework.listDescription')}</p>
      </div>

      {assignments.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assignments.map((assignment) => (
            <div key={assignment.id} className="bg-white rounded-lg shadow-sm p-6 border-l-4" style={{ borderColor: assignment.subject.color }}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <BookOpen className="w-5 h-5" style={{ color: assignment.subject.color }} />
                  <span className="text-sm font-medium" style={{ color: assignment.subject.color }}>
                    {assignment.subject.name}
                  </span>
                </div>
                {assignment.submission ? (
                  <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                    {t('homework.submitted')}
                  </span>
                ) : (
                  <span className="px-2 py-1 rounded text-xs font-medium bg-orange-100 text-orange-800">
                    {t('homework.toSubmit')}
                  </span>
                )}
              </div>
              <h3 className="font-bold text-gray-900 mb-2">{assignment.title}</h3>
              <p className="text-sm text-gray-600 mb-3">{assignment.description}</p>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-2 text-gray-600">
                  <Calendar className="w-4 h-4" />
                  <span>{t('homework.dueDateLabel')} {format(new Date(assignment.due_date), 'dd/MM/yyyy')}</span>
                </div>
                <span className="text-gray-500">{assignment.max_points} pts</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-xl text-gray-600">{t('homework.noHomework')}</p>
        </div>
      )}
    </div>
  );
}
