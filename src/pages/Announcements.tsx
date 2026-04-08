import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, X, Send, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { hasAdminAccess } from '../lib/impersonation';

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
  class?: {
    name: string;
  };
}

export default function Announcements() {
  const { t } = useTranslation();
  const { user, school } = useAuth();
  const { activeYear } = useSchoolYear();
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

  useEffect(() => {
    if (activeYear) {
      loadData();
    }
  }, [activeYear]);

  const loadData = async () => {
    if (!activeYear) return;

    try {
      setLoading(true);

      const [announcementsRes, classesRes] = await Promise.all([
        supabase
          .from('announcements')
          .select(`
            id, title, content, target_audience,
            target_class_id, created_at,
            class:classes(name)
          `)
          .eq('school_id', school!.id)
          .eq('school_year_id', activeYear.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('classes')
          .select('id, name')
          .eq('school_id', school!.id)
          .eq('school_year_id', activeYear.id)
          .order('name')
      ]);

      setAnnouncements(announcementsRes.data || []);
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
          reference_id: announcement.id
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
        : [...prev.target_audience, audience]
    }));
  };

  const deleteAnnouncement = async (id: string) => {
    if (!confirm(t('communications.confirmDelete'))) return;

    try {
      const { error } = await supabase
        .from('announcements')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting announcement:', error);
    }
  };

  if (loading) {
    return <div className="text-xl">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">
              {t('communications.manage')}
            </h1>
            <p className="text-xl opacity-90">{t('communications.manageDescription')}</p>
          </div>
          {hasAdminAccess(user) && (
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

      {announcements.length > 0 ? (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  {t('communications.title')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  {t('communications.audience')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  {t('communications.class')}
                </th>
                
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  {t('common.date')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  {t('common.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {announcements.map((announcement) => (
                <tr key={announcement.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{announcement.title}</div>
                    <div className="text-sm text-gray-600 truncate max-w-xs">
                      {announcement.content}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {announcement.target_audience.join(', ')}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {announcement.class?.name || t('communications.allClasses')}
                  </td>
                  
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {format(new Date(announcement.created_at), 'dd/MM/yyyy')}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <button
                      onClick={() => deleteAnnouncement(announcement.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      {t('common.delete')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-xl text-gray-600">{t('communications.noAnnouncements')}</p>
        </div>
      )}

      {showModal && (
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
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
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
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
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
                    {['students', 'parents', 'teachers'].map((audience) => (
                      <label key={audience} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.target_audience.includes(audience)}
                          onChange={() => toggleAudience(audience)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                        />
                        <span className="text-gray-700">{t(`roles.${audience === 'students' ? 'student' : audience === 'parents' ? 'parent' : 'teacher'}`)}</span>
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
                    onChange={(e) => setFormData({ ...formData, target_class_id: e.target.value || null })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">{t('communications.allClasses')}</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>{cls.name}</option>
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
