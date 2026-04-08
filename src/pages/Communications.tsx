
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, X, Send, AlertCircle, Bell, Check, Clock, Megaphone } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { hasAdminAccess, getEffectiveRole } from '../lib/impersonation';

interface Class {
  id: string;
  name: string;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  target_audience: string[];
  target_class_id: string | null;
  created_at: string;
  author_id: string;
  is_read?: boolean;
}

export default function Communications() {
  const { t } = useTranslation();
  const { user, school } = useAuth();
  const { activeYear, loading: yearLoading } = useSchoolYear();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    target_audience: [] as string[],
    target_class_id: null as string | null,
  });

  const effectiveRole = getEffectiveRole(user);
  const canManage = hasAdminAccess(user) || effectiveRole === 'teacher';

  useEffect(() => {
    if (!yearLoading && activeYear) {
      loadData();
    } else if (!yearLoading) {
      setLoading(false);
    }
  }, [activeYear, yearLoading]);

  const loadData = async () => {
    if (!activeYear || !school) return;

    try {
      setLoading(true);

      // ===== DEBUG LOGS =====
      console.log('=== COMMUNICATIONS DEBUG START ===');
      console.log('User ID:', user?.id);
      console.log('User role:', user?.role);
      console.log('Effective role:', effectiveRole);
      console.log('Can manage:', canManage);
      console.log('School ID:', school.id);
      console.log('Active Year ID:', activeYear.id);
      // Test auth session
const { data: sessionData } = await supabase.auth.getSession();
console.log('Auth session user ID:', sessionData?.session?.user?.id);
console.log('Auth session email:', sessionData?.session?.user?.email);

      // ===== END DEBUG =====

      // VERSION TEST : sans jointures pour isoler le problème
      let query = supabase
        .from('announcements')
        .select('id, title, content, target_audience, target_class_id, created_at, author_id')
        .eq('school_id', school.id)
        .eq('school_year_id', activeYear.id)
        .order('created_at', { ascending: false });

      if (!canManage) {
        query = query.eq('published', true);
      }

      const [announcementsRes, classesRes] = await Promise.all([
        query,
        canManage
          ? supabase
              .from('classes')
              .select('id, name')
              .eq('school_id', school.id)
              .eq('school_year_id', activeYear.id)
              .order('name')
          : Promise.resolve({ data: [], error: null }),
      ]);

      // ===== DEBUG LOGS =====
      console.log('Announcements data:', JSON.stringify(announcementsRes.data));
      console.log('Announcements error:', JSON.stringify(announcementsRes.error));
      console.log('Announcements count:', announcementsRes.data?.length);
      console.log('Classes data:', JSON.stringify(classesRes.data));
      console.log('Classes error:', JSON.stringify(classesRes.error));
      // ===== END DEBUG =====

      const { data: reads } = await supabase
        .from('announcement_reads')
        .select('announcement_id')
        .eq('user_id', user!.id);

      const readIds = new Set(reads?.map(r => r.announcement_id) || []);

      setAnnouncements(
        (announcementsRes.data || []).map(a => ({
          ...a,
          is_read: readIds.has(a.id),
        }))
      );
      setClasses(classesRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.content || formData.target_audience.length === 0) {
      alert(t('communications.fillRequired'));
      return;
    }

    if (!activeYear) {
      alert(t('common.alerts.no_active_year'));
      return;
    }

    try {
      const { data: announcementResult, error } = await supabase.rpc('create_announcement', {
        p_author_id: user!.id,
        p_school_id: school!.id,
        p_school_year_id: activeYear.id,
        p_title: formData.title,
        p_content: formData.content,
        p_target_audience: formData.target_audience,
        p_target_class_id: formData.target_class_id,
      });

      if (error) throw error;
      const announcement = announcementResult as { id: string };

      const roles = formData.target_audience.map(audience => {
        if (audience === 'students') return 'student';
        if (audience === 'parents') return 'parent';
        if (audience === 'teachers') return 'teacher';
        return audience;
      });

      let usersQuery = supabase
        .from('users')
        .select('id')
        .eq('school_id', school!.id)
        .in('role', roles);

      if (formData.target_class_id) {
        const { data: enrollments } = await supabase
          .from('class_enrollments')
          .select('student_id')
          .eq('class_id', formData.target_class_id);

        if (enrollments && enrollments.length > 0) {
          const studentIds = enrollments.map(e => e.student_id);
          usersQuery = usersQuery.in('id', studentIds);
        }
      }

      const { data: targetUsers } = await usersQuery;

      if (targetUsers && targetUsers.length > 0) {
        const notifications = targetUsers.map(targetUser => ({
          user_id: targetUser.id,
          type: 'announcement',
          title: t('communications.notifications.new_announcement'),
          message: formData.title,
          reference_id: announcement.id,
        }));

        await supabase.from('notifications').insert(notifications);
      }

      setShowModal(false);
      setFormData({
        title: '',
        content: '',
        target_audience: [],
        target_class_id: null,
      });
      loadData();
    } catch (error) {
      console.error('Error creating announcement:', error);
      alert(t('common.error'));
    }
  };

  const toggleAudience = (audience: string) => {
    setFormData(prev => ({
      ...prev,
      target_audience: prev.target_audience.includes(audience)
        ? prev.target_audience.filter(a => a !== audience)
        : [...prev.target_audience, audience],
    }));
  };

  const deleteAnnouncement = async (id: string) => {
    if (!confirm(t('communications.confirmDelete'))) return;

    try {
      const { error } = await supabase.from('announcements').delete().eq('id', id);
      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting announcement:', error);
    }
  };

  const markAsRead = async (announcementId: string) => {
    try {
      const { error } = await supabase
        .from('announcement_reads')
        .upsert(
          { announcement_id: announcementId, user_id: user!.id },
          { onConflict: 'announcement_id,user_id', ignoreDuplicates: false }
        );

      if (error) {
        console.error('Error marking as read:', error);
        return;
      }

      await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user!.id)
        .eq('type', 'announcement')
        .eq('reference_id', announcementId);

      setAnnouncements(prev =>
        prev.map(a => (a.id === announcementId ? { ...a, is_read: true } : a))
      );
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  if (loading || yearLoading) {
    return <div className="text-xl text-slate-600">{t('common.loading')}</div>;
  }

  if (!activeYear) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
        <Clock className="h-16 w-16 text-yellow-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('schoolYear.noActiveYear')}</h2>
        <p className="text-gray-600 mb-4">{t('schoolYear.pleaseCreateYear')}</p>
        {hasAdminAccess(user) && (
          <button
            onClick={() => (window.location.href = '/school-years')}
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
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <Megaphone className="w-10 h-10" />
              <h1 className="text-4xl font-bold">{t('communications.title')}</h1>
            </div>
            <p className="text-xl opacity-90">
              {canManage ? t('communications.manageDescription') : t('communications.description')}
            </p>
          </div>
          {canManage && (
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-white text-slate-900 rounded-lg hover:bg-slate-100 transition-colors font-bold"
            >
              <Plus className="w-5 h-5" />
              {t('communications.create')}
            </button>
          )}
        </div>
      </div>

      {/* Announcements list */}
      {announcements.length > 0 ? (
        <div className="space-y-4">
          {announcements.map(announcement => (
            <div
              key={announcement.id}
              onClick={() => !announcement.is_read && markAsRead(announcement.id)}
              className={`bg-white rounded-xl shadow-sm border-2 p-6 transition-all cursor-pointer hover:shadow-md ${
                !announcement.is_read ? 'border-blue-300 bg-blue-50/30' : 'border-gray-200'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      {announcement.title}
                      {!announcement.is_read && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 text-xs font-bold text-blue-700 bg-blue-100 rounded-full">
                          {t('communications.new') || 'Nouveau'}
                        </span>
                      )}
                    </h3>
                    <div className="flex items-center gap-2">
                      {!announcement.is_read && <Check className="w-5 h-5 text-green-600" />}
                      {canManage && (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            deleteAnnouncement(announcement.id);
                          }}
                          className="text-red-500 hover:text-red-700 text-sm"
                        >
                          {t('common.delete')}
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-slate-700 mb-3 whitespace-pre-wrap">{announcement.content}</p>

                  <div className="flex items-center gap-4 text-sm text-slate-500 flex-wrap">
                    <span>{format(new Date(announcement.created_at), 'dd/MM/yyyy HH:mm')}</span>
                    {canManage && (
                      <>
                        <span>•</span>
                        <span>{announcement.target_audience?.join(', ')}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-xl text-gray-600">{t('communications.noAnnouncements')}</p>
        </div>
      )}

      {/* Create announcement modal (only for admin/teacher) */}
      {showModal && canManage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-2xl font-bold">{t('communications.create')}</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('communications.title')} *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('communications.content')} *
                  </label>
                  <textarea
                    value={formData.content}
                    onChange={e => setFormData({ ...formData, content: e.target.value })}
                    rows={6}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('communications.targetAudience')} *
                  </label>
                  <div className="space-y-2">
                    {['students', 'parents', 'teachers'].map(audience => (
                      <label key={audience} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.target_audience.includes(audience)}
                          onChange={() => toggleAudience(audience)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                        />
                        <span className="text-gray-700">
                          {t(
                            `roles.${
                              audience === 'students'
                                ? 'student'
                                : audience === 'parents'
                                ? 'parent'
                                : 'teacher'
                            }`
                          )}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('communications.targetClass')}
                  </label>
                  <select
                    value={formData.target_class_id || ''}
                    onChange={e =>
                      setFormData({ ...formData, target_class_id: e.target.value || null })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">{t('communications.allClasses')}</option>
                    {classes.map(cls => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-6 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Send className="w-5 h-5" />
                  {t('communications.publish')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

