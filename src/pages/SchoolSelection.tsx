import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { School as SchoolIcon, MapPin, Globe } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { School } from '../types';

export default function SchoolSelection() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { setSchool } = useAuth();
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedWilaya, setSelectedWilaya] = useState('');

  const isRTL = i18n.language === 'ar';

  useEffect(() => {
  const savedSchool = localStorage.getItem('edunote_selected_school');

  if (savedSchool) {
    setSchool(JSON.parse(savedSchool));
    navigate('/login');
    return;
  }

  loadSchools();
}, []);


  const loadSchools = async () => {
    try {
      const { data, error } = await supabase
        .from('schools')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setSchools(data || []);
    } catch (error) {
      console.error('Error loading schools:', error);
    } finally {
      setLoading(false);
    }
  };

  const wilayas = Array.from(
  new Set(schools.map(s => s.wilaya).filter(Boolean))
).sort();

  const filteredSchools = schools.filter((school) => {
  const name = isRTL && school.name_ar ? school.name_ar : school.name;

  const matchesSearch =
    name.toLowerCase().includes(search.toLowerCase());

  const matchesWilaya =
    !selectedWilaya || school.wilaya === selectedWilaya;

  return matchesSearch && matchesWilaya;
});



  const handleSelectSchool = (school: School) => {
    setSchool(school);
    localStorage.setItem('edunote_selected_school', JSON.stringify(school));
    navigate('/login');
  };

  const handleBack = () => {
    navigate('/');
  };

  const toggleLanguage = () => {
    const newLang = i18n.language === 'fr' ? 'ar' : 'fr';
    i18n.changeLanguage(newLang);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center">
        <div className="text-white text-xl">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-blue-600 to-blue-800 ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="absolute top-4 left-4 rtl:left-auto rtl:right-4">
        <button
          onClick={handleBack}
          className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-lg transition-colors"
        >
          <span>{t('common.back')}</span>
        </button>
      </div>

      <div className="absolute top-4 right-4 rtl:right-auto rtl:left-4">
        <button
          onClick={toggleLanguage}
          className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-lg transition-colors"
        >
          <Globe className="w-5 h-5" />
          <span>{i18n.language === 'fr' ? 'العربية' : 'Français'}</span>
        </button>
      </div>

      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-2xl mb-6 shadow-xl">
            <SchoolIcon className="w-12 h-12 text-blue-600" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">EduNote DZ</h1>
          <p className="text-xl text-blue-100">{t('auth.selectSchool')}</p>
        </div>

        <div className="max-w-4xl mx-auto mb-8 grid gap-4 md:grid-cols-2">
  {/* Recherche */}
  <input
    type="text"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    placeholder={t('auth.searchSchool')}
    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
  />

  {/* Wilaya */}
  <select
    value={selectedWilaya}
    onChange={(e) => setSelectedWilaya(e.target.value)}
    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
  >
    <option value="">{t('auth.allWilayas')}</option>
    {wilayas.map((wilaya) => (
      <option key={wilaya} value={wilaya}>
        {wilaya}
      </option>
    ))}
  </select>
</div>


        <div className="max-w-4xl mx-auto grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredSchools.map((school) => (

            <button
              key={school.id}
              onClick={() => handleSelectSchool(school)}
              className="bg-white rounded-xl p-6 shadow-lg hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-200 text-left rtl:text-right"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <SchoolIcon className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {isRTL && school.name_ar ? school.name_ar : school.name}
              </h3>
              <div className="flex items-center text-sm text-gray-600 space-x-2 rtl:space-x-reverse">
                <MapPin className="w-4 h-4" />
                <span>{school.city}, {school.wilaya}</span>
              </div>
            </button>
          ))}
        </div>

        {filteredSchools.length === 0 && (

          <div className="text-center text-white mt-12">
            <p className="text-xl">{t('common.noData')}</p>
          </div>
        )}

        <div className="max-w-4xl mx-auto mt-12 text-center">
          <button
            onClick={() => navigate('/staff-login')}
            className="text-white/60 hover:text-white text-sm transition-colors underline"
          >
            {t('auth.staffLogin')}
          </button>
        </div>
      </div>
    </div>
  );
}
