import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Save, Settings } from 'lucide-react';

interface SchoolSettings {
  id: string;
  bulletin_header: string;
  ministry_name: string;
  school_name_ar: string;
  school_address: string;
  school_phone: string;
  school_email: string;
  logo_url: string;
  bulletin_footer: string;
}

export default function BulletinSettings() {
  const { t } = useTranslation();
  const { user, school } = useAuth();
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const { data } = await supabase
        .from('school_settings')
        .select('*')
        .eq('school_id', user!.school_id)
        .maybeSingle();

      if (data) {
        setSettings(data);
      } else {
        setSettings({
          id: '',
          bulletin_header: 'République Algérienne Démocratique et Populaire',
          ministry_name: 'Ministère de l\'Éducation Nationale',
          school_name_ar: school?.name_ar || '',
          school_address: '',
          school_phone: '',
          school_email: '',
          logo_url: '',
          bulletin_footer: ''
        });
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      showMessage('error', t('bulletinSettings.loadingError'));
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSave = async () => {
    if (!settings) return;

    setSaving(true);
    try {
      if (settings.id) {
        const { error } = await supabase
          .from('school_settings')
          .update({
            bulletin_header: settings.bulletin_header,
            ministry_name: settings.ministry_name,
            school_name_ar: settings.school_name_ar,
            school_address: settings.school_address,
            school_phone: settings.school_phone,
            school_email: settings.school_email,
            logo_url: settings.logo_url,
            bulletin_footer: settings.bulletin_footer,
            updated_at: new Date().toISOString()
          })
          .eq('id', settings.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('school_settings')
          .insert({
            school_id: user!.school_id,
            ...settings
          });

        if (error) throw error;
      }

      showMessage('success', t('bulletinSettings.updateSuccess'));
      loadSettings();
    } catch (error: any) {
      console.error('Error saving settings:', error);
      showMessage('error', t('bulletinSettings.updateError') + ': ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">{t('common.loading')}</div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="p-6">
        <div className="text-center text-red-600">{t('bulletinSettings.loadingError')}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <h1 className="text-4xl font-bold mb-2">{t('bulletinSettings.title')}</h1>
        <p className="text-xl opacity-90">{t('bulletinSettings.description')}</p>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
          <p className={`text-sm font-medium ${message.type === 'success' ? 'text-green-800' : 'text-red-800'}`}>
            {message.text}
          </p>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm p-6 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center space-x-2">
            <Settings className="w-6 h-6" />
            <span>{t('bulletinSettings.bulletinHeader')}</span>
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('bulletinSettings.mainHeaderText')}
              </label>
              <input
                type="text"
                value={settings.bulletin_header}
                onChange={(e) => setSettings({ ...settings, bulletin_header: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="République Algérienne Démocratique et Populaire"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('bulletinSettings.ministryName')}
              </label>
              <input
                type="text"
                value={settings.ministry_name}
                onChange={(e) => setSettings({ ...settings, ministry_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Ministère de l'Éducation Nationale"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">{t('bulletinSettings.schoolInfo')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('bulletinSettings.schoolNameFrench')}
              </label>
              <input
                type="text"
                value={school?.name || ''}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
              />
              <p className="mt-1 text-xs text-gray-500">{t('bulletinSettings.editableInGeneralSettings')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('bulletinSettings.schoolNameArabic')}
              </label>
              <input
                type="text"
                value={settings.school_name_ar}
                onChange={(e) => setSettings({ ...settings, school_name_ar: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="اسم المدرسة بالعربية"
                dir="rtl"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('bulletinSettings.schoolAddress')}
              </label>
              <input
                type="text"
                value={settings.school_address}
                onChange={(e) => setSettings({ ...settings, school_address: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Adresse de l'établissement"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('bulletinSettings.schoolPhone')}
              </label>
              <input
                type="tel"
                value={settings.school_phone}
                onChange={(e) => setSettings({ ...settings, school_phone: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="+213 XX XX XX XX XX"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={settings.school_email}
                onChange={(e) => setSettings({ ...settings, school_email: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="contact@ecole.dz"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('bulletinSettings.schoolLogo')}
              </label>
              <input
                type="url"
                value={settings.logo_url}
                onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="https://example.com/logo.png"
              />
              <p className="mt-1 text-xs text-gray-500">{t('bulletinSettings.logoInfo')}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">{t('bulletinSettings.footer')}</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('bulletinSettings.footerText')}
            </label>
            <textarea
              value={settings.bulletin_footer}
              onChange={(e) => setSettings({ ...settings, bulletin_footer: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder={t('bulletinSettings.footerPlaceholder')}
            />
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6">
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            <Save className="w-5 h-5" />
            <span>{saving ? t('bulletinSettings.saving') : t('bulletinSettings.saveSettings')}</span>
          </button>
        </div>
      </div>

      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">{t('bulletinSettings.preview')}</h3>
        <p className="text-sm text-blue-800">
          {t('bulletinSettings.previewInfo')}
        </p>
      </div>
    </div>
  );
}
