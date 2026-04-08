import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { useState, useEffect } from 'react';

export default function LanguageTest() {
  const { t, i18n } = useTranslation();
  const { language, setLanguage, forceRender } = useLanguage();
  const [componentRenderCount, setComponentRenderCount] = useState(0);

  useEffect(() => {
    setComponentRenderCount(prev => prev + 1);
  });

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold mb-6">Language Test</h1>

        <div className="mb-6 p-4 bg-blue-50 rounded">
          <p><strong>i18n.language:</strong> {i18n.language}</p>
          <p><strong>Context language:</strong> {language}</p>
          <p><strong>Direction:</strong> {document.documentElement.dir}</p>
          <p><strong>Component render count:</strong> {componentRenderCount}</p>
          <p><strong>Force render counter:</strong> {forceRender}</p>
          <p><strong>localStorage language:</strong> {localStorage.getItem('language')}</p>
        </div>

        <div className="flex gap-4 mb-8">
          <button
            onClick={() => setLanguage('fr')}
            className={`px-6 py-3 rounded-lg font-medium ${
              language === 'fr'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-800'
            }`}
          >
            Français (FR)
          </button>
          <button
            onClick={() => setLanguage('ar')}
            className={`px-6 py-3 rounded-lg font-medium ${
              language === 'ar'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-800'
            }`}
          >
            العربية (AR)
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-4 border rounded">
            <p className="text-sm text-gray-600">common.welcome</p>
            <p className="text-xl font-semibold">{t('common.welcome')}</p>
          </div>

          <div className="p-4 border rounded">
            <p className="text-sm text-gray-600">landing.header.home</p>
            <p className="text-xl font-semibold">{t('landing.header.home')}</p>
          </div>

          <div className="p-4 border rounded">
            <p className="text-sm text-gray-600">landing.header.advantages</p>
            <p className="text-xl font-semibold">{t('landing.header.advantages')}</p>
          </div>

          <div className="p-4 border rounded">
            <p className="text-sm text-gray-600">auth.login</p>
            <p className="text-xl font-semibold">{t('auth.login')}</p>
          </div>
        </div>

        <div className="mt-8 p-4 bg-gray-50 rounded">
          <h3 className="font-bold mb-2">Available Resources:</h3>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(Object.keys(i18n.store.data), null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
