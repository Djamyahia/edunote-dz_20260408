import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { LogIn, ArrowLeft, Globe, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function StaffLogin() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isRTL = i18n.language === 'ar';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);
    setError('');

    try {
      const { data, error: rpcError } = await supabase.rpc('login_user', {
        p_username: username,
        p_password: password
      });

      if (rpcError) throw rpcError;

      // The function returns an array with one element
      const userData = Array.isArray(data) && data.length > 0 ? data[0] : null;

      if (!userData || !userData.id) {
        setError(t('auth.invalidCredentials'));
        return;
      }

      if (userData.role !== 'super_admin') {
        setError(t('auth.superAdminOnly'));
        setLoading(false);
        return;
      }

      // Try to sign in with Supabase Auth if user has auth account
      try {
        const authEmail = userData.email || `${userData.username}@${userData.school_id || 'system'}.edunote.local`;
        await supabase.auth.signInWithPassword({
          email: authEmail,
          password: password,
        });
      } catch (authError) {
        // If auth sign in fails, continue anyway
        console.log('Auth sign in skipped for user without auth account');
      }

      setUser(userData);
      localStorage.setItem('edunote_user', JSON.stringify(userData));
      localStorage.removeItem('edunote_selected_school');

      navigate('/super-admin');
    } catch (err) {
      console.error('Login error:', err);
      setError(t('auth.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  const toggleLanguage = () => {
    const newLang = i18n.language === 'fr' ? 'ar' : 'fr';
    i18n.changeLanguage(newLang);
    localStorage.setItem('language', newLang);
  };

  const handleBack = () => {
    navigate('/schools');
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 -left-4 w-96 h-96 bg-orange-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute top-0 -right-4 w-96 h-96 bg-amber-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-96 h-96 bg-yellow-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      <div className={`absolute top-6 ${isRTL ? 'left-6' : 'right-6'} z-10`}>
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-xl transition-all duration-200 border border-white/10"
        >
          <Globe className="w-5 h-5" />
          <span className="font-medium">{i18n.language === 'fr' ? 'العربية' : 'Français'}</span>
        </button>
      </div>

      <div className="w-full max-w-md relative z-10">
        <button
          onClick={handleBack}
          className={`flex items-center gap-2 text-white mb-6 hover:text-orange-200 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
        >
          <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
          <span>{t('common.back')}</span>
        </button>

        <div className="bg-white rounded-2xl shadow-2xl p-8 backdrop-blur-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-orange-600 to-amber-700 rounded-2xl mb-4 shadow-lg">
              <Shield className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">EduNote</h1>
            <p className="text-gray-600 font-medium">
              {t('auth.staffLoginTitle')}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                {t('auth.username')}
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-shadow"
                placeholder={t('auth.enterUsername')}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                {t('auth.password')}
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-shadow"
                placeholder={t('auth.enterPassword')}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex items-center justify-center gap-3 bg-gradient-to-r from-orange-600 to-amber-600 text-white py-3 px-6 rounded-xl font-medium shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 transition-all duration-200 hover:scale-[1.02] ${
                loading ? 'opacity-50 cursor-not-allowed' : ''
              } ${isRTL ? 'flex-row-reverse' : ''}`}
            >
              <LogIn className="w-5 h-5" />
              <span>{loading ? t('common.loading') : t('auth.login')}</span>
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              {t('auth.staffLoginNote')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
