import { useTranslation } from 'react-i18next';

export function useI18n() {
  const { t, i18n } = useTranslation();

  return {
    t,
    language: i18n.language,
    setLanguage: (lang: 'fr' | 'ar') => i18n.changeLanguage(lang),
    isRTL: i18n.language === 'ar',
  };
}


