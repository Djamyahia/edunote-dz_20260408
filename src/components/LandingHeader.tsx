import { Link, useLocation } from 'react-router-dom';
import { Menu, X, BookOpen } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '../hooks/useI18n';
import { useLanguage } from '../contexts/LanguageContext';

export default function LandingHeader() {
  const location = useLocation();
  const { t } = useI18n();
  const { language, setLanguage } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigation = [
    { name: t('landing.header.home'), href: '/home' },
    { name: t('landing.header.advantages'), href: '/advantages' },
    { name: t('landing.header.forSchools'), href: '/for-schools' },
    { name: t('landing.header.forTeachers'), href: '/for-teachers' },
    { name: t('landing.header.forParents'), href: '/for-parents' },
    { name: t('landing.header.forStudents'), href: '/for-students' },
    { name: t('landing.header.tutorial'), href: '/tutorial' },
    { name: t('landing.header.pricing'), href: '/pricing' },
    { name: t('landing.header.contact'), href: '/contact' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm shadow-sm">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/home" className="flex items-center gap-2">
            <BookOpen className="h-8 w-8 text-blue-600" />
            <span className="text-2xl font-bold text-gray-900">EduNote</span>
          </Link>

          <div className="hidden lg:flex items-center gap-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(item.href)
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {item.name}
              </Link>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-3">
            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setLanguage('fr')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                  language === 'fr'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                FR
              </button>
              <button
                onClick={() => setLanguage('ar')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                  language === 'ar'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                AR
              </button>
            </div>
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              {t('landing.header.login')}
            </Link>
            <Link
              to="/register-school"
              className="px-4 py-2 text-sm font-medium text-green-600 border border-green-600 rounded-lg hover:bg-green-50 transition-colors"
            >
              {t('landing.header.yourSchool')}
            </Link>
            <Link
              to="/demo"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {t('landing.header.tryDemo')}
            </Link>
          </div>

          <button
            className="lg:hidden p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X className="h-6 w-6 text-gray-700" />
            ) : (
              <Menu className="h-6 w-6 text-gray-700" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t">
            <div className="flex flex-col gap-2">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive(item.href)
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {item.name}
                </Link>
              ))}
              <div className="flex flex-col gap-2 mt-4 pt-4 border-t">
                <div className="flex items-center justify-center gap-1 bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => {
                      setLanguage('fr');
                      setMobileMenuOpen(false);
                    }}
                    className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-all ${
                      language === 'fr'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    FR
                  </button>
                  <button
                    onClick={() => {
                      setLanguage('ar');
                      setMobileMenuOpen(false);
                    }}
                    className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-all ${
                      language === 'ar'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    AR
                  </button>
                </div>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
                >
                  {t('landing.header.login')}
                </Link>
                <Link
                  to="/register-school"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 text-sm font-medium text-green-600 border border-green-600 rounded-lg hover:bg-green-50 text-center"
                >
                  {t('landing.header.yourSchool')}
                </Link>
                <Link
                  to="/demo"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 text-center"
                >
                  {t('landing.header.tryDemo')}
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
