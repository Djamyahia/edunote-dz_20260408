import { Link } from 'react-router-dom';
import { GraduationCap, ClipboardList, MessageSquare, BarChart3, Clock, Smile, CheckCircle, ArrowRight } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';

export default function ForTeachers() {
  const { t } = useI18n();

  const features = [
    {
      icon: ClipboardList,
      title: t('landing.forTeachers.features.gradeManagement'),
      description: t('landing.forTeachers.features.gradeDesc')
    },
    {
      icon: MessageSquare,
      title: t('landing.forTeachers.features.parentCommunication'),
      description: t('landing.forTeachers.features.parentDesc')
    },
    {
      icon: BarChart3,
      title: t('landing.forTeachers.features.classStats'),
      description: t('landing.forTeachers.features.classStatsDesc')
    },
    {
      icon: Clock,
      title: t('landing.forTeachers.features.absenceManagement'),
      description: t('landing.forTeachers.features.absenceDesc')
    }
  ];

  const benefits = [
    t('landing.forTeachers.benefits.simpleEntry'),
    t('landing.forTeachers.benefits.autoBulletins'),
    t('landing.forTeachers.benefits.noPaper'),
    t('landing.forTeachers.benefits.easyCommunication'),
    t('landing.forTeachers.benefits.accessStats'),
    t('landing.forTeachers.benefits.timeGain')
  ];

  return (
    <div className="min-h-screen bg-white pt-16">
      <section className="bg-gradient-to-br from-green-600 to-green-800 text-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <GraduationCap className="h-16 w-16" />
          </div>
          <h1 className="text-5xl font-bold mb-6">{t('landing.forTeachers.title')}</h1>
          <p className="text-xl text-green-100 max-w-3xl mb-8">
            {t('landing.forTeachers.subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              to="/demo"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold text-green-600 bg-white rounded-xl hover:bg-gray-50 transition-all"
            >
              {t('landing.forTeachers.learnMore')}
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <Smile className="h-16 w-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('landing.forTeachers.toolsTitle')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('landing.forTeachers.toolsDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="p-6 bg-white rounded-2xl border-2 border-gray-100 hover:border-green-300 hover:shadow-xl transition-all"
              >
                <div className="h-12 w-12 bg-green-100 rounded-xl flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-green-50 to-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            {t('landing.forTeachers.whyLove')}
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((benefit, index) => (
              <div
                key={index}
                className="flex items-start gap-3 p-4 bg-white rounded-xl shadow-sm"
              >
                <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0 mt-0.5" />
                <span className="text-gray-700 font-medium">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-900">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-6">
            {t('landing.forTeachers.simplify')}
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            {t('landing.forTeachers.simplifyDesc')}
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold text-gray-900 bg-white rounded-xl hover:bg-gray-100 transition-all"
          >
            {t('landing.forTeachers.learnMore')}
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
