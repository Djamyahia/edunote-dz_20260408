import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Settings, Calendar, Clock, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface SchoolConfig {
  week_start_day: string;
  weekend_days: string[];
}
 
export default function SchoolSettings() {
  const { t } = useTranslation();
  const { user, school } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<SchoolConfig>({
    week_start_day: 'sunday',
    weekend_days: ['friday', 'saturday']
  });

  const daysOfWeek = [
    { value: 'sunday' },
    { value: 'monday' },
    { value: 'tuesday' },
    { value: 'wednesday' },
    { value: 'thursday' },
    { value: 'friday' },
    { value: 'saturday' }
  ];

  useEffect(() => {
    loadSchoolConfig();
  }, [school]);

  const loadSchoolConfig = async () => {
    if (!school) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('schools')
        .select('week_start_day, weekend_days')
        .eq('id', school.id)
        .single();

      if (error) throw error;

      if (data) {
        setConfig({
          week_start_day: data.week_start_day || 'sunday',
          weekend_days: data.weekend_days || ['friday', 'saturday']
        });
      }
    } catch (error) {
      console.error('Error loading school config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!school) return;

    try {
      setSaving(true);
      const { error } = await supabase
        .from('schools')
        .update({
          week_start_day: config.week_start_day,
          weekend_days: config.weekend_days
        })
        .eq('id', school.id);

      if (error) throw error;

      alert(t('schoolSettings.save_success'));
    } catch (error) {
      console.error('Error saving config:', error);
      alert(t('schoolSettings.save_error'));
    } finally {
      setSaving(false);
    }
  };

  const toggleWeekendDay = (day: string) => {
    setConfig(prev => {
      const isSelected = prev.weekend_days.includes(day);
      const newWeekendDays = isSelected
        ? prev.weekend_days.filter(d => d !== day)
        : [...prev.weekend_days, day];

      return { ...prev, weekend_days: newWeekendDays };
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-xl text-gray-600">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center space-x-3">
          <Settings className="w-10 h-10" />
          <h1 className="text-4xl font-bold">{t('defaultSubjects.title')}</h1>
        </div>
      </div>
     </div>
    
      <div className="bg-white rounded-xl shadow-md p-6 space-y-6">
        <div>
          <div className="flex items-center space-x-2 mb-4">
            <Calendar className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">{t('schoolSettings.timing_settings')}</h2>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Clock className="w-4 h-4 inline mr-2" />
                {t('schoolSettings.week_start')}
              </label>
              <select
                value={config.week_start_day}
                onChange={(e) => setConfig({ ...config, week_start_day: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                {daysOfWeek.map(day => (
                  <option key={day.value} value={day.value}>
                    {t(`schedule.days.${day.value}`)}
                  </option>
                ))}
              </select>
              <p className="text-sm text-gray-500 mt-1">
                {t('schoolSettings.comment1')}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('schoolSettings.weekend_days')}
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {daysOfWeek.map(day => (
                  <label
                    key={day.value}
                    className={`
                      flex items-center justify-center p-3 border-2 rounded-lg cursor-pointer transition-all
                      ${config.weekend_days.includes(day.value)
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-blue-300'
                      }
                    `}
                  >
                    <input
                      type="checkbox"
                      checked={config.weekend_days.includes(day.value)}
                      onChange={() => toggleWeekendDay(day.value)}
                      className="sr-only"
                    />
                    <div className="text-center">
                      <div className="font-medium">{t(`schedule.days.${day.value}`)}</div>
                    </div>
                  </label>
                ))}
              </div>
              <p className="text-sm text-gray-500 mt-2">
                {t('schoolSettings.comment2')}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 font-bold"
          >
            <Save className="w-5 h-5" />
            <span>{saving ? t('schoolSettings.saving') : t('schoolSettings.save_config')}</span>
          </button>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-bold text-blue-900 mb-2">{t('schoolSettings.defaults_info1')}</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• {t('schoolSettings.defaults_info2')}</li>
          <li>• {t('schoolSettings.defaults_info3')}</li>
          <li>• {t('schoolSettings.defaults_info4')}</li>
        </ul>
      </div>
    </div>
  );
}
