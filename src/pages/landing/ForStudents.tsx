import { Link } from 'react-router-dom';
import { BookOpen, Target, Trophy, Calendar, FileText, Smartphone, CheckCircle, ArrowRight } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';

export default function ForStudents() {
  const { t } = useI18n();

  const features = [
    {
      icon: Target,
      title: t('landing.forStudents.features.yourGrades'),
      description: t('landing.forStudents.features.gradesDesc')
    },
    {
      icon: Calendar,
      title: t('landing.forStudents.features.schedule'),
      description: t('landing.forStudents.features.scheduleDesc')
    },
    {
      icon: FileText,
      title: t('landing.forStudents.features.homework'),
      description: t('landing.forStudents.features.homeworkDesc')
    },
    {
      icon: Trophy,
      title: t('landing.forStudents.features.progressTracking'),
      description: t('landing.forStudents.features.progressDesc')
    }
  ];

  const benefits = [
    t('landing.forStudents.benefits.accessInfo'),
    t('landing.forStudents.benefits.consultBulletins'),
    t('landing.forStudents.benefits.receiveNotif'),
    t('landing.forStudents.benefits.trackProgress'),
    t('landing.forStudents.benefits.useOnPhone'),
    t('landing.forStudents.benefits.shareSchedule')
  ];

  return (
    <div className="min-h-screen bg-white pt-16">
      <section className="bg-gradient-to-br from-orange-500 to-orange-700 text-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <BookOpen className="h-16 w-16" />
          </div>
          <h1 className="text-5xl font-bold mb-6">{t('landing.forStudents.title')}</h1>
          <p className="text-xl text-orange-100 max-w-3xl mb-8">
            {t('landing.forStudents.subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              to="/demo"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold text-orange-600 bg-white rounded-xl hover:bg-gray-50 transition-all"
            >
              {t('landing.forStudents.discoverApp')}
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <Smartphone className="h-16 w-16 text-orange-600 mx-auto mb-4" />
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('landing.forStudents.everythingYouNeed')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('landing.forStudents.everythingDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="p-6 bg-white rounded-2xl border-2 border-gray-100 hover:border-orange-300 hover:shadow-xl transition-all"
              >
                <div className="h-12 w-12 bg-orange-100 rounded-xl flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-orange-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-orange-50 to-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((benefit, index) => (
              <div
                key={index}
                className="flex items-start gap-3 p-4 bg-white rounded-xl shadow-sm"
              >
                <CheckCircle className="h-6 w-6 text-orange-600 flex-shrink-0 mt-0.5" />
                <span className="text-gray-700 font-medium">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-900">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-6">
            {t('landing.forStudents.takeControl')}
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            {t('landing.forStudents.takeControlDesc')}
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
