import React, { createContext, useContext, useState, useEffect } from 'react';
import i18n from '../lib/i18n';

interface LanguageContextType {
  language: string;
  setLanguage: (lang: string) => void;
  toggleLanguage: () => void;
  isRTL: boolean;
  getLocalizedSubjectName: (subject: any) => string;
  forceRender: number;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState(() => {
    return localStorage.getItem('language') || 'fr';
  });
  const [forceRender, setForceRender] = useState(0);
  const isRTL = language === 'ar';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  }, [language, isRTL]);

  useEffect(() => {
    const handleLanguageChange = (lng: string) => {
      setLanguageState(lng);
      document.documentElement.lang = lng;
      document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr';
      localStorage.setItem('language', lng);
      setForceRender(prev => prev + 1);
    };

    i18n.on('languageChanged', handleLanguageChange);

    if (i18n.language !== language) {
      i18n.changeLanguage(language);
    }

    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, []);

  const changeLanguage = async (newLang: string) => {
    if (newLang === language && newLang === i18n.language) {
      return;
    }

    try {
      await i18n.changeLanguage(newLang);
      setLanguageState(newLang);
      localStorage.setItem('language', newLang);
      document.documentElement.lang = newLang;
      document.documentElement.dir = newLang === 'ar' ? 'rtl' : 'ltr';
      setForceRender(prev => prev + 1);
    } catch (error) {
      console.error('Error changing language:', error);
    }
  };

  const toggleLanguage = () => {
    const newLang = language === 'fr' ? 'ar' : 'fr';
    changeLanguage(newLang);
  };

  const getLocalizedSubjectName = (subject: any): string => {
    if (!subject) return '';
    if (language === 'ar' && subject.name_ar) {
      return subject.name_ar;
    }
    return subject.name_fr || subject.name || '';
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, toggleLanguage, isRTL, getLocalizedSubjectName, forceRender }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

