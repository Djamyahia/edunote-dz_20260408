import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Users,
  BarChart3,
  Clock,
  Shield,
  Globe,
  CheckCircle,
  ArrowRight,
  School,
  FileText,
  Calendar,
  Bell,
  Sparkles,
} from 'lucide-react';

export default function Landing() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isRTL = i18n.language === 'ar';

  const toggleLanguage = () => {
    const newLang = i18n.language === 'fr' ? 'ar' : 'fr';
    i18n.changeLanguage(newLang);
  };

  const features = [
    {
      icon: GraduationCap,
      title: i18n.language === 'fr' ? 'Gestion des notes' : 'إدارة النقاط',
      description: i18n.language === 'fr'
        ? 'Saisie, consultation et calcul automatique des moyennes et classements'
        : 'إدخال واستشارة وحساب تلقائي للمعدلات والترتيب',
    },
    {
      icon: Users,
      title: i18n.language === 'fr' ? 'Multi-utilisateurs' : 'متعدد المستخدمين',
      description: i18n.language === 'fr'
        ? 'Admin, enseignants, élèves et parents avec interfaces dédiées'
        : 'مدير، أساتذة، تلاميذ وأولياء بواجهات مخصصة',
    },
    {
      icon: Calendar,
      title: i18n.language === 'fr' ? 'Emploi du temps' : 'جدول الحصص',
      description: i18n.language === 'fr'
        ? 'Emplois du temps interactifs et consultables par tous'
        : 'جداول حصص تفاعلية قابلة للاستشارة من الجميع',
    },
    {
      icon: FileText,
      title: i18n.language === 'fr' ? 'Devoirs en ligne' : 'واجبات عبر الإنترنت',
      description: i18n.language === 'fr'
        ? 'Publication, rendu et correction des devoirs numériquement'
        : 'نشر وتسليم وتصحيح الواجبات رقمياً',
    },
    {
      icon: Bell,
      title: i18n.language === 'fr' ? 'Notifications temps réel' : 'إشعارات فورية',
      description: i18n.language === 'fr'
        ? 'Alertes instantanées pour notes, absences et devoirs'
        : 'تنبيهات فورية للنقاط والغيابات والواجبات',
    },
    {
      icon: Shield,
      title: i18n.language === 'fr' ? 'Sécurisé et fiable' : 'آمن وموثوق',
      description: i18n.language === 'fr'
        ? 'Données chiffrées et isolation complète par établissement'
        : 'بيانات مشفرة وعزل كامل حسب المؤسسة',
    },
  ];

  const benefits = [
    i18n.language === 'fr' ? 'Gain de temps pour les enseignants' : 'توفير الوقت للأساتذة',
    i18n.language === 'fr' ? 'Suivi en temps réel pour les parents' : 'متابعة فورية للأولياء',
    i18n.language === 'fr' ? 'Interface intuitive et moderne' : 'واجهة بديهية وعصرية',
    i18n.language === 'fr' ? 'Support technique réactif' : 'دعم فني سريع',
    i18n.language === 'fr' ? 'Conformité au système algérien' : 'مطابق للنظام الجزائري',
    i18n.language === 'fr' ? 'Mises à jour régulières' : 'تحديثات منتظمة',
  ];

  const stats = [
    { value: '10,000+', label: i18n.language === 'fr' ? 'Élèves' : 'تلميذ' },
    { value: '500+', label: i18n.language === 'fr' ? 'Enseignants' : 'أستاذ' },
    { value: '50+', label: i18n.language === 'fr' ? 'Établissements' : 'مؤسسة' },
    { value: '99.9%', label: i18n.language === 'fr' ? 'Disponibilité' : 'توفر' },
  ];

  return (
    <div className={`min-h-screen bg-white ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-gray-200 z-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl flex items-center justify-center">
                <School className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">EduNote DZ</span>
            </div>

            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <button
                onClick={toggleLanguage}
                className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 text-gray-700 hover:text-blue-600 transition-colors"
              >
                <Globe className="w-5 h-5" />
                <span>{i18n.language === 'fr' ? 'العربية' : 'Français'}</span>
              </button>
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-2 text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                {i18n.language === 'fr' ? 'Connexion' : 'تسجيل الدخول'}
              </button>
              <button
                onClick={() => navigate('/register')}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                {i18n.language === 'fr' ? "S'inscrire" : 'التسجيل'}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 bg-gradient-to-br from-blue-50 via-white to-blue-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-blue-100 text-blue-700 rounded-full mb-6">
                <Sparkles className="w-4 h-4" />
                <span className="text-sm font-medium">
                  {i18n.language === 'fr' ? 'Solution de gestion scolaire N°1 en Algérie' : 'حل الإدارة المدرسية رقم 1 في الجزائر'}
                </span>
              </div>
              <h1 className="text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                {i18n.language === 'fr' ? 'La gestion scolaire' : 'الإدارة المدرسية'}
                <span className="block text-blue-600">
                  {i18n.language === 'fr' ? 'simplifiée' : 'المبسطة'}
                </span>
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                {i18n.language === 'fr'
                  ? 'EduNote DZ modernise la gestion de votre établissement scolaire. Notes, absences, devoirs, emploi du temps : tout en un seul endroit.'
                  : 'يقوم EduNote DZ بتحديث إدارة مؤسستكم التعليمية. النقاط، الغيابات، الواجبات، جدول الحصص: كل شيء في مكان واحد.'}
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={() => navigate('/register')}
                  className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-lg transition-colors flex items-center justify-center space-x-2 rtl:space-x-reverse group"
                >
                  <span>{i18n.language === 'fr' ? 'Commencer gratuitement' : 'ابدأ مجاناً'}</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
                </button>
                <button
                  onClick={() => navigate('/demo')}
                  className="px-8 py-4 bg-white hover:bg-gray-50 text-gray-900 rounded-xl font-semibold text-lg transition-colors border-2 border-gray-200"
                >
                  {i18n.language === 'fr' ? 'Voir la démo' : 'عرض توضيحي'}
                </button>
              </div>
            </div>

            <div className="relative">
              <div className="relative bg-gradient-to-br from-blue-600 to-blue-800 rounded-3xl shadow-2xl p-8 transform hover:scale-105 transition-transform duration-300">
                <div className="bg-white rounded-2xl p-6 mb-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3 rtl:space-x-reverse">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <GraduationCap className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">
                          {i18n.language === 'fr' ? 'Moyenne générale' : 'المعدل العام'}
                        </div>
                        <div className="text-sm text-gray-500">Trimestre 1</div>
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-blue-600">15.8</div>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded-full" style={{ width: '79%' }}></div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                    <div className="text-white/80 text-sm mb-1">
                      {i18n.language === 'fr' ? 'Classement' : 'الترتيب'}
                    </div>
                    <div className="text-2xl font-bold text-white">3/28</div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                    <div className="text-white/80 text-sm mb-1">
                      {i18n.language === 'fr' ? 'Présence' : 'الحضور'}
                    </div>
                    <div className="text-2xl font-bold text-white">96%</div>
                  </div>
                </div>
              </div>
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-yellow-400 rounded-full opacity-20 blur-2xl"></div>
              <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-blue-400 rounded-full opacity-20 blur-2xl"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-blue-600">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl lg:text-5xl font-bold text-white mb-2">{stat.value}</div>
                <div className="text-blue-100">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {i18n.language === 'fr' ? 'Fonctionnalités complètes' : 'وظائف كاملة'}
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {i18n.language === 'fr'
                ? 'Tout ce dont vous avez besoin pour gérer votre établissement efficacement'
                : 'كل ما تحتاجه لإدارة مؤسستك بكفاءة'}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group p-8 bg-white border-2 border-gray-100 hover:border-blue-200 rounded-2xl transition-all hover:shadow-xl"
              >
                <div className="w-14 h-14 bg-blue-100 group-hover:bg-blue-600 rounded-xl flex items-center justify-center mb-6 transition-colors">
                  <feature.icon className="w-7 h-7 text-blue-600 group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                {i18n.language === 'fr' ? 'Pourquoi choisir EduNote DZ ?' : 'لماذا تختار EduNote DZ؟'}
              </h2>
              <p className="text-xl text-gray-600 mb-8">
                {i18n.language === 'fr'
                  ? 'Une solution pensée spécifiquement pour le système éducatif algérien'
                  : 'حل مصمم خصيصاً للنظام التعليمي الجزائري'}
              </p>
              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-start space-x-3 rtl:space-x-reverse">
                    <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-1" />
                    <span className="text-lg text-gray-700">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-lg">
                  <BarChart3 className="w-10 h-10 text-blue-600 mb-4" />
                  <h4 className="font-bold text-gray-900 mb-2">
                    {i18n.language === 'fr' ? 'Statistiques détaillées' : 'إحصائيات مفصلة'}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {i18n.language === 'fr' ? 'Analyses et rapports complets' : 'تحليلات وتقارير كاملة'}
                  </p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-lg">
                  <Clock className="w-10 h-10 text-green-600 mb-4" />
                  <h4 className="font-bold text-gray-900 mb-2">
                    {i18n.language === 'fr' ? 'Gain de temps' : 'توفير الوقت'}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {i18n.language === 'fr' ? 'Automatisation des tâches' : 'أتمتة المهام'}
                  </p>
                </div>
              </div>
              <div className="space-y-6 mt-12">
                <div className="bg-white p-6 rounded-2xl shadow-lg">
                  <Globe className="w-10 h-10 text-purple-600 mb-4" />
                  <h4 className="font-bold text-gray-900 mb-2">
                    {i18n.language === 'fr' ? 'Multilingue' : 'متعدد اللغات'}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {i18n.language === 'fr' ? 'Français et Arabe' : 'الفرنسية والعربية'}
                  </p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-lg">
                  <Shield className="w-10 h-10 text-red-600 mb-4" />
                  <h4 className="font-bold text-gray-900 mb-2">
                    {i18n.language === 'fr' ? 'Sécurité maximale' : 'أمان أقصى'}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {i18n.language === 'fr' ? 'Données protégées' : 'بيانات محمية'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-blue-600 to-blue-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-6">
            {i18n.language === 'fr' ? 'Prêt à moderniser votre école ?' : 'هل أنت مستعد لتحديث مدرستك؟'}
          </h2>
          <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto">
            {i18n.language === 'fr'
              ? "Rejoignez les centaines d'établissements qui font confiance à EduNote DZ"
              : 'انضم إلى المئات من المؤسسات التي تثق في EduNote DZ'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/register')}
              className="px-8 py-4 bg-white hover:bg-gray-100 text-blue-600 rounded-xl font-semibold text-lg transition-colors"
            >
              {i18n.language === 'fr' ? 'Créer un compte gratuitement' : 'إنشاء حساب مجاني'}
            </button>
            <button
              onClick={() => navigate('/demo')}
              className="px-8 py-4 bg-blue-500 hover:bg-blue-400 text-white rounded-xl font-semibold text-lg transition-colors"
            >
              {i18n.language === 'fr' ? 'Demander une démo' : 'طلب عرض توضيحي'}
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-3 rtl:space-x-reverse mb-4">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                  <School className="w-6 h-6 text-white" />
                </div>
                <span className="text-xl font-bold text-white">EduNote DZ</span>
              </div>
              <p className="text-sm">
                {i18n.language === 'fr'
                  ? 'La solution de gestion scolaire pour les établissements algériens'
                  : 'حل الإدارة المدرسية للمؤسسات الجزائرية'}
              </p>
            </div>

            

            <div>
              <h4 className="text-white font-semibold mb-4">
                {i18n.language === 'fr' ? 'Nous contacter' : 'اتصل بنا'}
              </h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    {i18n.language === 'fr' ? 'edunote.dz@gmail.com' : 'edunote.dz@gmail.com'}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 text-center text-sm">
            <p>© 2024 EduNote DZ. {i18n.language === 'fr' ? 'Tous droits réservés.' : 'جميع الحقوق محفوظة.'}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
