import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Plus, Edit2, Trash2, Check, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';
import { supabase } from '../lib/supabase';

interface SchoolYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

export default function SchoolYears() {
  const { t } = useTranslation();
  const { school, user } = useAuth();
  const { refreshActiveYear } = useSchoolYear();
  const [schoolYears, setSchoolYears] = useState<SchoolYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingYear, setEditingYear] = useState<SchoolYear | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    start_date: '',
    end_date: '',
  });

  useEffect(() => {
    loadSchoolYears();
  }, []);

  const loadSchoolYears = async () => {
    try {
      const { data, error } = await supabase.rpc('get_school_years', {
        p_user_id: user!.id,
      });

      if (error) throw error;

      setSchoolYears(data || []);
    } catch (error) {
      console.error('Error loading school years:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.start_date || !formData.end_date) {
      alert(t('schoolYears.fill_all_fields'));
      return;
    }

    try {
      if (editingYear) {
        const { error } = await supabase.rpc('update_school_year', {
          p_user_id: user!.id,
          p_year_id: editingYear.id,
          p_name: formData.name,
          p_start_date: formData.start_date,
          p_end_date: formData.end_date,
        });

        if (error) throw error;
      } else {
        const { error } = await supabase.rpc('create_school_year', {
          p_user_id: user!.id,
          p_name: formData.name,
          p_start_date: formData.start_date,
          p_end_date: formData.end_date,
          p_is_active: false,
        });

        if (error) throw error;
      }

      setShowForm(false);
      setEditingYear(null);
      setFormData({ name: '', start_date: '', end_date: '' });
      loadSchoolYears();
    } catch (error) {
      console.error('Error saving school year:', error);
      alert(t('schoolYears.save_error'));
    }
  };

  const handleSetActive = async (yearId: string) => {
    try {
      const { error } = await supabase.rpc('set_active_school_year', {
        p_user_id: user!.id,
        p_year_id: yearId,
      });

      if (error) throw error;

      await loadSchoolYears();
      await refreshActiveYear();
      alert(t('schoolYears.activated_success'));
    } catch (error: any) {
      console.error('Error setting active year:', error);
      alert(`${t('schoolYears.activation_error')}: ${error.message}`);
    }
  };

  const handleDelete = async (yearId: string) => {
    if (!confirm(t('schoolYears.delete_confirm'))) {
      return;
    }

    try {
      const { error } = await supabase.rpc('delete_school_year', {
        p_user_id: user!.id,
        p_year_id: yearId,
      });

      if (error) throw error;

      loadSchoolYears();
      alert(t('schoolYears.deleted_success'));
    } catch (error: any) {
      console.error('Error deleting school year:', error);
      alert(`${t('schoolYears.deletion_error')}: ${error.message}`);
    }
  };

  const handleEdit = (year: SchoolYear) => {
    setEditingYear(year);
    setFormData({
      name: year.name,
      start_date: year.start_date,
      end_date: year.end_date,
    });
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingYear(null);
    setFormData({ name: '', start_date: '', end_date: '' });
  };

  if (loading) {
    return <div className="p-6 text-center">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center space-x-3 mb-2">
          <Calendar className="w-10 h-10" />
          <h1 className="text-4xl font-bold">{t('schoolYears.title')}</h1>
        </div>
        <p className="text-xl opacity-90">{t('schoolYears.subtitle')}</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-900">{t('schoolYears.years_list')}</h2>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-5 h-5" />
              <span>{t('schoolYears.new_year')}</span>
            </button>
          )}
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              {editingYear ? t('schoolYears.edit_year') : t('schoolYears.new_year_title')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('schoolYears.name_label')}
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="2024-2025"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('schoolYears.start_date')}</label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('schoolYears.end_date')}</label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                {t('schoolYears.cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {editingYear ? t('schoolYears.save') : t('schoolYears.create')}
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {schoolYears.map((year) => (
            <div
              key={year.id}
              className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                year.is_active
                  ? 'border-green-500 bg-green-50'
                  : 'border-gray-200 bg-white hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center space-x-4">
                {year.is_active && (
                  <div className="flex items-center space-x-2 px-3 py-1 bg-green-600 text-white rounded-full text-sm font-bold">
                    <Check className="w-4 h-4" />
                    <span>{t('schoolYears.active')}</span>
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{year.name}</h3>
                  <p className="text-sm text-gray-600">
                    {t('schoolYears.from')} {new Date(year.start_date).toLocaleDateString('fr-FR')} {t('schoolYears.to')}{' '}
                    {new Date(year.end_date).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {!year.is_active && (
                  <button
                    onClick={() => handleSetActive(year.id)}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-bold"
                  >
                    {t('schoolYears.activate')}
                  </button>
                )}
                <button
                  onClick={() => handleEdit(year)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                >
                  <Edit2 className="w-5 h-5" />
                </button>
                {!year.is_active && (
                  <button
                    onClick={() => handleDelete(year.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {schoolYears.length === 0 && (
          <div className="text-center py-8 text-gray-600">
            {t('schoolYears.no_years')}
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-bold text-blue-900 mb-2">{t('schoolYears.important_info')}</h3>
        <p className="text-sm text-blue-800">
          {t('schoolYears.active_year_info')}
        </p>
      </div>
    </div>
  );
}
