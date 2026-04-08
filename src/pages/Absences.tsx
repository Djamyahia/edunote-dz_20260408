import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Calendar, FileText } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useParent } from '../contexts/ParentContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { hasAdminAccess } from '../lib/impersonation';

interface Absence {
  id: string;
  date: string;
  status: string;
  period: string;
  start_time?: string;
  end_time?: string;
  student: {
    first_name: string;
    last_name: string;
  };
  class: {
    name: string;
  };
  justification_status: string;
  justification_reason?: string;
}

interface ProcessedAbsence {
  id: string;
  ids: string[];
  date: string;
  status: string;
  period: string;
  timeInfo: string;
  isFullDay: boolean;
  student: {
    first_name: string;
    last_name: string;
  };
  class: {
    name: string;
  };
  justification_status: string;
  justification_reason?: string;
  totalDuration?: number;
}

const calculateDurationInHours = (startTime: string, endTime: string): number => {
  const [startHours, startMinutes] = startTime.split(':').map(Number);
  const [endHours, endMinutes] = endTime.split(':').map(Number);

  const startTotalMinutes = startHours * 60 + startMinutes;
  const endTotalMinutes = endHours * 60 + endMinutes;

  return (endTotalMinutes - startTotalMinutes) / 60;
};


const processAbsences = (absences: Absence[]): ProcessedAbsence[] => {
  // Étape 1 : Regrouper les absences par élève + date
  const groupedByStudentDate = new Map<string, Absence[]>();

  absences.forEach((absence) => {
    const key = `${absence.student.first_name}_${absence.student.last_name}_${absence.date}`;
    if (!groupedByStudentDate.has(key)) {
      groupedByStudentDate.set(key, []);
    }
    groupedByStudentDate.get(key)!.push(absence);
  });

  const processed: ProcessedAbsence[] = [];

  groupedByStudentDate.forEach((group, key) => {
    // Compter uniquement les absences (pas les retards) pour la règle "journée complète"
    const absenceCount = group.filter((a) => a.status === 'absent').length;
    const isFullDay = absenceCount >= 4;

    if (isFullDay) {
      // Journée complète : regrouper toutes les absences en une seule ligne
      const allIds = group.map((a) => a.id);
      const sortedGroup = [...group].sort((a, b) => {
        const aTime = a.start_time || '00:00';
        const bTime = b.start_time || '00:00';
        return aTime.localeCompare(bTime);
      });

      const firstStart = sortedGroup[0]?.start_time?.substring(0, 5) || '';
      const lastEnd = sortedGroup[sortedGroup.length - 1]?.end_time?.substring(0, 5) || '';

      // Calculer la durée totale
      let totalDuration = 0;
      sortedGroup.forEach((a) => {
        if (a.start_time && a.end_time) {
          totalDuration += calculateDurationInHours(a.start_time, a.end_time);
        }
      });

      // Prendre le statut de justification le plus "avancé"
      // Priorité : pending > rejected > not_justified > approved
      const justStatuses = group.map((a) => a.justification_status);
      let justStatus = 'not_justified';
      if (justStatuses.includes('pending')) justStatus = 'pending';
      else if (justStatuses.includes('rejected')) justStatus = 'rejected';
      else if (justStatuses.includes('approved') && justStatuses.every((s) => s === 'approved'))
        justStatus = 'approved';

      // Combiner les raisons de justification
      const reasons = group
        .map((a) => a.justification_reason)
        .filter(Boolean);
      const combinedReason = [...new Set(reasons)].join(' | ');

      processed.push({
        id: allIds[0],
        ids: allIds,
        date: group[0].date,
        status: 'absent',
        period: `${firstStart} - ${lastEnd}`,
        timeInfo: `Journée complète (${absenceCount} créneaux)`,
        isFullDay: true,
        student: group[0].student,
        class: group[0].class,
        justification_status: justStatus,
        justification_reason: combinedReason || undefined,
        totalDuration,
      });
    } else {
      // Moins de 4 absences : afficher chaque créneau individuellement
      group.forEach((absence) => {
        processed.push({
          id: absence.id,
          ids: [absence.id],
          date: absence.date,
          status: absence.status,
          period: absence.period || '',
          timeInfo:
            absence.period && absence.period !== ''
              ? absence.period
              : absence.start_time && absence.end_time
              ? `${absence.start_time.substring(0, 5)} - ${absence.end_time.substring(0, 5)}`
              : '-',
          isFullDay: false,
          student: absence.student,
          class: absence.class,
          justification_status: absence.justification_status,
          justification_reason: absence.justification_reason,
        });
      });
    }
  });

  // Trier par date décroissante, puis par nom d'élève
  return processed.sort((a, b) => {
    const dateCompare = new Date(b.date).getTime() - new Date(a.date).getTime();
    if (dateCompare !== 0) return dateCompare;
    return `${a.student.last_name} ${a.student.first_name}`.localeCompare(
      `${b.student.last_name} ${b.student.first_name}`
    );
  });
};



export default function Absences() {
  const { t } = useTranslation();
  const { user, school } = useAuth();
  const { selectedChild } = useParent();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [processedAbsences, setProcessedAbsences] = useState<ProcessedAbsence[]>([]);
  const [loading, setLoading] = useState(true);
  const [justifyingId, setJustifyingId] = useState<string | null>(null);
  const [justificationReason, setJustificationReason] = useState('');

  useEffect(() => {
    if (yearLoading) return;

    loadAbsences();
  }, [selectedChild, activeYear, yearLoading]);

  const loadAbsences = async () => {
    try {
      setLoading(true);

      if (!activeYear) {
        setAbsences([]);
        setProcessedAbsences([]);
        setLoading(false);
        return;
      }

      let query = supabase
        .from('attendances')
        .select(`
          id, date, status, period, start_time, end_time, justification_status, justification_reason,
          student:students!attendances_student_id_fkey(
            users!students_id_fkey(first_name, last_name)
          ),
          class:classes!attendances_class_id_fkey(name, school_id)
        `)
        .eq('school_year_id', activeYear.id)
        .in('status', ['absent', 'late'])
        .order('date', { ascending: false });

      if (user?.role === 'student') {
        query = query.eq('student_id', user.id);
      } else if (user?.role === 'parent' && selectedChild?.id) {
        query = query.eq('student_id', selectedChild.id);
      } else if (hasAdminAccess(user)) {
        query = query.eq('class.school_id', school!.id);
      }

      const { data } = await query.limit(200);
      const mappedData = (data || []).map((item: any) => ({
        ...item,
        student: {
          first_name: item.student.users.first_name,
          last_name: item.student.users.last_name,
        },
      }));
      setAbsences(mappedData);
      setProcessedAbsences(processAbsences(mappedData));
    } catch (error) {
      console.error('Error loading absences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJustify = async (ids: string[]) => {
  if (!justificationReason.trim()) {
    alert(t('absences.alerts.enter_justification_reason'));
    return;
  }

  try {
    for (const id of ids) {
      await supabase
        .from('attendances')
        .update({
          justification_status: 'pending',
          justification_reason: justificationReason
        })
        .eq('id', id);
    }

    setJustifyingId(null);
    setJustificationReason('');
    loadAbsences();
  } catch (error) {
    console.error('Error justifying absence:', error);
    alert(t('absences.alerts.error_justifying'));
  }
};


  const handleApproveJustification = async (ids: string[]) => {
    try {
      for (const id of ids) {
        await supabase
          .from('attendances')
          .update({
            justification_status: 'approved'
          })
          .eq('id', id);
      }

      loadAbsences();
    } catch (error) {
      console.error('Error approving justification:', error);
      alert(t('absences.alerts.error_approving'));
    }
  };

  const handleRejectJustification = async (ids: string[]) => {
    try {
      for (const id of ids) {
        await supabase
          .from('attendances')
          .update({
            justification_status: 'rejected'
          })
          .eq('id', id);
      }

      loadAbsences();
    } catch (error) {
      console.error('Error rejecting justification:', error);
      alert(t('absences.alerts.error_rejecting'));
    }
  };

  if (loading) {
    return <div className="text-xl text-slate-600">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center space-x-3 mb-2">
          <AlertCircle className="w-10 h-10" />
          <h1 className="text-4xl font-bold">{t('absences.title')}</h1>
        </div>
        <p className="text-xl opacity-90">{t('absences.subtitle')}</p>
      </div>

      {processedAbsences.length > 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">{t('common.date')}</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">{t('users.student')}</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">{t('classes.class')}</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">{t('absences.schedule')}</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">{t('common.status')}</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">{t('absences.justification')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {processedAbsences.map((absence) => (
                <tr key={absence.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-slate-900">
                    {format(new Date(absence.date), 'dd/MM/yyyy')}
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-slate-900">
                    {absence.student.first_name} {absence.student.last_name}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {absence.class.name}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    <span className={absence.isFullDay ? 'font-semibold text-slate-900' : ''}>
                      {absence.timeInfo}
                    </span>
                    {absence.isFullDay && absence.totalDuration && (
                      <span className="block text-xs text-slate-500 mt-1">
                        ({absence.totalDuration.toFixed(1)}h)
                      </span> 
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      absence.status === 'absent'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-orange-100 text-orange-800'
                    }`}>
                      {absence.status === 'absent' ? t('attendance.status.absent') : t('attendance.status.late')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {justifyingId === absence.id ? (
                      <div className="space-y-2">
                        <textarea
                          value={justificationReason}
                          onChange={(e) => setJustificationReason(e.target.value)}
                          placeholder={t('absences.form.reason_placeholder')}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          rows={2}
                        />
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleJustify(absence.ids)}
                            className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700"
                          >
                            {t('common.save')}
                          </button>
                          <button
                            onClick={() => {
                              setJustifyingId(null);
                              setJustificationReason('');
                            }}
                            className="px-3 py-1 bg-slate-200 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-300"
                          >
                            {t('common.cancel')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                            absence.justification_status === 'approved'
                              ? 'bg-green-100 text-green-800'
                              : absence.justification_status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : absence.justification_status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-slate-100 text-slate-800'
                          }`}>
                            {absence.justification_status === 'approved'
                              ? t('absences.status.justified')
                              : absence.justification_status === 'pending'
                              ? t('absences.status.pending')
                              : absence.justification_status === 'rejected'
                              ? t('absences.status.rejected')
                              : t('absences.status.not_justified')}
                          </span>
                          {user?.role === 'parent' && absence.justification_status !== 'approved' && absence.justification_status !== 'pending' && (
                            <button
                              onClick={() => setJustifyingId(absence.id)}
                              className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs hover:bg-blue-700 font-bold shadow-sm"
                            >
                              {t('absences.actions.justify')}
                            </button>
                          )}
                          {hasAdminAccess(user) && absence.justification_status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleApproveJustification(absence.ids)}
                                className="px-3 py-1 bg-green-600 text-white rounded-lg text-xs hover:bg-green-700 font-bold shadow-sm"
                              >
                                {t('absences.actions.approve') || 'Approuver'}
                              </button>
                              <button
                                onClick={() => handleRejectJustification(absence.ids)}
                                className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs hover:bg-red-700 font-bold shadow-sm"
                              >
                                {t('absences.actions.reject') || 'Rejeter'}
                              </button>
                            </>
                          )}
                        </div>
                        {absence.justification_reason && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 text-xs mt-1">
                            <p className="text-blue-700 font-medium mb-1">{t('absences.reason') || 'Justification'}:</p>
                            <p className="text-blue-900">{absence.justification_reason}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <AlertCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-xl text-slate-600">{t('absences.no_absences')}</p>
        </div>
      )}
    </div>
  );
}
