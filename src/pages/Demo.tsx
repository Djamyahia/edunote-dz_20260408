import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Copy, ArrowLeft, Globe, User, GraduationCap, Users as UsersIcon, ShieldCheck } from 'lucide-react';

export default function Demo() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isRTL = i18n.language === 'ar';

  const toggleLanguage = () => {
    const newLang = i18n.language === 'fr' ? 'ar' : 'fr';
    i18n.changeLanguage(newLang);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const demoAccounts = [
    {
      role: 'admin',
      icon: ShieldCheck,
      color: 'purple',
      title: i18n.language === 'fr' ? 'Administrateur' : 'المدير',
      description: i18n.language === 'fr'
        ? 'Gestion complète de l\'établissement'
        : 'إدارة كاملة للمؤسسة',
      username: 'ADMIN001',
      password: 'ADMIN001',
    },
    {
      role: 'teacher',
      icon: User,
      color: 'blue',
      title: i18n.language === 'fr' ? 'Enseignant' : 'الأستاذ',
      description: i18n.language === 'fr'
        ? 'Saisie notes, devoirs, appels'
        : 'إدخال النقاط والواجبات والحضور',
      username: 'PROF001',
      password: 'PROF001',
    },
    {
      role: 'student',
      icon: GraduationCap,
      color: 'green',
      title: i18n.language === 'fr' ? 'Élève' : 'التلميذ',
      description: i18n.language === 'fr'
        ? 'Consultation notes et devoirs'
        : 'استشارة النقاط والواجبات',
      username: 'ELEVE001',
      password: 'ELEVE001',
    },
    {
      role: 'parent',
      icon: UsersIcon,
      color: 'orange',
      title: i18n.language === 'fr' ? 'Parent' : 'الولي',
      description: i18n.language === 'fr'
        ? 'Suivi des enfants'
        : 'متابعة الأطفال',
      username: 'PARENT001',
      password: 'PARENT001',
    },
  ];

  const colorClasses = {
    purple: {
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      icon: 'bg-purple-100 text-purple-600',
      button: 'bg-purple-600 hover:bg-purple-700',
    },
    blue: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      icon: 'bg-blue-100 text-blue-600',
      button: 'bg-blue-600 hover:bg-blue-700',
    },
    green: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      icon: 'bg-green-100 text-green-600',
      button: 'bg-green-600 hover:bg-green-700',
    },
    orange: {
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      icon: 'bg-orange-100 text-orange-600',
      button: 'bg-orange-600 hover:bg-orange-700',
    },
  };

  return (
    <div className={`min-h-screen bg-gradient-to-br from-blue-50 to-gray-50 ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="absolute top-4 left-4 rtl:left-auto rtl:right-4">
        <button
          onClick={() => navigate('/')}
          className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-white hover:bg-gray-50 rounded-lg shadow-sm transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{t('common.back')}</span>
        </button>
      </div>

      <div className="absolute top-4 right-4 rtl:right-auto rtl:left-4">
        <button
          onClick={toggleLanguage}
          className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-white hover:bg-gray-50 rounded-lg shadow-sm transition-colors"
        >
          <Globe className="w-5 h-5" />
          <span>{i18n.language === 'fr' ? 'العربية' : 'Français'}</span>
        </button>
      </div>

      <div className="container mx-auto px-4 py-16 max-w-6xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
            {i18n.language === 'fr' ? 'Testez EduNote DZ' : 'اختبر EduNote DZ'}
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            {i18n.language === 'fr'
              ? 'Utilisez les comptes de démonstration ci-dessous pour explorer toutes les fonctionnalités selon votre rôle'
              : 'استخدم حسابات العرض التوضيحي أدناه لاستكشاف جميع الوظائف حسب دورك'}
          </p>
        </div>

        <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-6 mb-12">
          <div className="flex items-start space-x-4 rtl:space-x-reverse">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <GraduationCap className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 mb-2">
                {i18n.language === 'fr' ? 'Établissement de test : Lycée El Idrissi' : 'مؤسسة التجربة: ثانوية الإدريسي'}
              </h3>
              <p className="text-gray-700">
                {i18n.language === 'fr'
                  ? 'Sélectionnez "Lycée El Idrissi" lors de la connexion, puis utilisez l\'un des comptes ci-dessous'
                  : 'اختر "ثانوية الإدريسي" عند تسجيل الدخول، ثم استخدم أحد الحسابات أدناه'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-12">
          {demoAccounts.map((account) => {
            const colors = colorClasses[account.color as keyof typeof colorClasses];
            return (
              <div
                key={account.role}
                className={`${colors.bg} border-2 ${colors.border} rounded-2xl p-8 hover:shadow-xl transition-all`}
              >
                <div className="flex items-center space-x-4 rtl:space-x-reverse mb-6">
                  <div className={`w-16 h-16 ${colors.icon} rounded-2xl flex items-center justify-center`}>
                    <account.icon className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900">{account.title}</h3>
                    <p className="text-gray-600">{account.description}</p>
                  </div>
                </div>

                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {i18n.language === 'fr' ? 'Identifiant' : 'اسم المستخدم'}
                    </label>
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <input
                        type="text"
                        value={account.username}
                        readOnly
                        className="flex-1 px-4 py-3 bg-white border-2 border-gray-200 rounded-lg font-mono font-semibold"
                      />
                      <button
                        onClick={() => copyToClipboard(account.username)}
                        className="p-3 bg-white hover:bg-gray-50 border-2 border-gray-200 rounded-lg transition-colors"
                        title={i18n.language === 'fr' ? 'Copier' : 'نسخ'}
                      >
                        <Copy className="w-5 h-5 text-gray-600" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {i18n.language === 'fr' ? 'Mot de passe' : 'كلمة المرور'}
                    </label>
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <input
                        type="text"
                        value={account.password}
                        readOnly
                        className="flex-1 px-4 py-3 bg-white border-2 border-gray-200 rounded-lg font-mono font-semibold"
                      />
                      <button
                        onClick={() => copyToClipboard(account.password)}
                        className="p-3 bg-white hover:bg-gray-50 border-2 border-gray-200 rounded-lg transition-colors"
                        title={i18n.language === 'fr' ? 'Copier' : 'نسخ'}
                      >
                        <Copy className="w-5 h-5 text-gray-600" />
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    localStorage.setItem(
                      'edunote_selected_school',
                      JSON.stringify({
                        id: 'a1b2c3d4-e5f6-4a5b-8c7d-9e8f7a6b5c4d',
                        name: 'Lycée El Idrissi',
                        name_ar: 'ثانوية الإدريسي',
                        city: 'Alger',
                        wilaya: 'Alger',
                      })
                    );
                    navigate('/login');
                  }}
                  className={`w-full ${colors.button} text-white py-3 px-6 rounded-lg font-semibold transition-colors`}
                >
                  {i18n.language === 'fr' ? 'Se connecter avec ce compte' : 'تسجيل الدخول بهذا الحساب'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">
            {i18n.language === 'fr' ? 'Données de test disponibles' : 'بيانات الاختبار المتاحة'}
          </h3>
          <ul className="space-y-3 text-gray-700">
            <li className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
              <span>{i18n.language === 'fr' ? '8 élèves répartis dans 2 classes' : '8 تلاميذ موزعين على قسمين'}</span>
            </li>
            <li className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
              <span>{i18n.language === 'fr' ? '3 enseignants (Mathématiques, Physique, Français)' : '3 أساتذة (الرياضيات، الفيزياء، الفرنسية)'}</span>
            </li>
            <li className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
              <span>{i18n.language === 'fr' ? '7 matières avec coefficients' : '7 مواد مع المعاملات'}</span>
            </li>
            <li className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
              <span>{i18n.language === 'fr' ? 'Notes, absences, devoirs et emploi du temps' : 'النقاط، الغيابات، الواجبات وجدول الحصص'}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
