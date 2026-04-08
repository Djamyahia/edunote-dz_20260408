import { Link } from 'react-router-dom';
import { BookOpen, Shield, TrendingUp, Users, CheckCircle, ArrowRight } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';

export default function LandingHome() {
  const { t } = useI18n();

  const features = [
    {
      icon: BookOpen,
      title: t('landing.home.features.completeManagement'),
      description: t('landing.home.features.completeDesc')
    },
    {
      icon: Shield,
      title: t('landing.home.features.secure'),
      description: t('landing.home.features.secureDesc')
    },
    {
      icon: TrendingUp,
      title: t('landing.home.features.realTime'),
      description: t('landing.home.features.realTimeDesc')
    },
    {
      icon: Users,
      title: t('landing.home.features.communication'),
      description: t('landing.home.features.communicationDesc')
    }
  ];

  const benefits = [
    t('landing.home.benefits.timeGain'),
    t('landing.home.benefits.transparency'),
    t('landing.home.benefits.paperReduction'),
    t('landing.home.benefits.access247'),
    t('landing.home.benefits.autoBulletins'),
    t('landing.home.benefits.statistics')
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-5xl sm:text-6xl font-bold text-gray-900 mb-6">
            {t('landing.home.title')}
            <span className="block text-blue-600 mt-2">{t('landing.home.subtitle')}</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            {t('landing.home.description')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register-school"
              className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-all transform hover:scale-105 shadow-lg"
            >
              {t('landing.home.freeTrial')}
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              to="/demo"
              className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold text-blue-600 bg-white rounded-xl hover:bg-gray-50 transition-all border-2 border-blue-600"
            >
              {t('landing.home.seeDemo')}
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('landing.home.inspirationTitle')}
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              {t('landing.home.inspirationDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="p-6 bg-gradient-to-br from-blue-50 to-white rounded-2xl border border-blue-100 hover:shadow-lg transition-all"
              >
                <feature.icon className="h-12 w-12 text-blue-600 mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-600 to-blue-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">
              {t('landing.home.whyChoose')}
            </h2>
            <p className="text-xl text-blue-100">
              {t('landing.home.whyDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((benefit, index) => (
              <div
                key={index}
                className="flex items-start gap-3 p-4 bg-white/10 backdrop-blur-sm rounded-xl"
              >
                <CheckCircle className="h-6 w-6 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-white font-medium">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('landing.home.forWho')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('landing.home.forWhoDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: t('landing.home.profiles.schools'), href: '/for-schools', color: 'blue' },
              { title: t('landing.home.profiles.teachers'), href: '/for-teachers', color: 'green' },
              { title: t('landing.home.profiles.parents'), href: '/for-parents', color: 'purple' },
              { title: t('landing.home.profiles.students'), href: '/for-students', color: 'orange' }
            ].map((item) => (
              <Link
                key={item.title}
                to={item.href}
                className="p-8 bg-gradient-to-br from-gray-50 to-white rounded-2xl border-2 border-gray-200 hover:border-blue-400 hover:shadow-xl transition-all group"
              >
                <h3 className="text-2xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                  {item.title}
                </h3>
                <p className="text-gray-600 flex items-center gap-2">
                  {t('landing.home.discoverBenefits')}
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-gray-900 mb-6">
            {t('landing.home.readyTitle')}
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            {t('landing.home.readyDesc')}
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-all transform hover:scale-105 shadow-lg"
          >
            {t('landing.home.startNow')}
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="h-8 w-8 text-blue-400" />
                <span className="text-xl font-bold">EduNote</span>
              </div>
              <p className="text-gray-400">
                {t('landing.footer.tagline')}
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">{t('landing.footer.solutions')}</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/for-schools" className="hover:text-white">{t('landing.header.forSchools')}</Link></li>
                <li><Link to="/for-teachers" className="hover:text-white">{t('landing.header.forTeachers')}</Link></li>
                <li><Link to="/for-parents" className="hover:text-white">{t('landing.header.forParents')}</Link></li>
                <li><Link to="/for-students" className="hover:text-white">{t('landing.header.forStudents')}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">{t('landing.footer.resources')}</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/tutorial" className="hover:text-white">{t('landing.header.tutorial')}</Link></li>
                <li><Link to="/advantages" className="hover:text-white">{t('landing.header.advantages')}</Link></li>
                <li><Link to="/pricing" className="hover:text-white">{t('landing.header.pricing')}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">{t('landing.header.contact')}</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/contact" className="hover:text-white">{t('landing.header.contact')}</Link></li>
                <li><a href="mailto:support@edunote-dz.com" className="hover:text-white">support@edunote-dz.com</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-800 text-center text-gray-400">
            <p>&copy; 2024 EduNote. {t('landing.footer.allRightsReserved')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
