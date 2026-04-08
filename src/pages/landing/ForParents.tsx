import { Link } from 'react-router-dom';
import { Heart, Smartphone, Bell, Eye, MessageCircle, TrendingUp, CheckCircle, ArrowRight } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';



export default function ForParents() {
  const { t } = useI18n();



  const features = [
    {
      icon: Eye,
      title: t('landing.forParents.features.realTimeTracking'),
      description: t('landing.forParents.features.realTimeDesc')
    },
    {
      icon: Bell,
      title: t('landing.forParents.features.instantNotifications'),
      description: t('landing.forParents.features.notifDesc')
    },
    {
      icon: MessageCircle,
      title: t('landing.forParents.features.directCommunication'),
      description: t('landing.forParents.features.commDesc')
    },
    {
      icon: TrendingUp,
      title: t('landing.forParents.features.digitalBulletins'),
      description: t('landing.forParents.features.bulletinsDesc')
    },
    {
      icon: Smartphone,
      title: t('landing.forParents.features.accessAnywhere'),
      description: t('landing.forParents.features.accessDesc')
    }
  ];

  const advantages = [
    {
      title: t('landing.forParents.advantagesList.neverMiss'),
      description: t('landing.forParents.advantagesList.neverMissDesc')
    },
    {
      title: t('landing.forParents.advantagesList.anticipate'),
      description: t('landing.forParents.advantagesList.anticipateDesc')
    },
    {
      title: t('landing.forParents.advantagesList.stayInvolved'),
      description: t('landing.forParents.advantagesList.involvedDesc')
    },
    {
      title: t('landing.forParents.advantagesList.saveTime'),
      description: t('landing.forParents.advantagesList.saveTimeDesc')
    }
  ];

  return (
    <div className="min-h-screen bg-white pt-16">
      <section className="bg-gradient-to-br from-purple-600 to-purple-800 text-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Heart className="h-16 w-16" />
          </div>
          <h1 className="text-5xl font-bold mb-6">{t('landing.forParents.title')}</h1>
          <p className="text-xl text-purple-100 max-w-3xl mb-8">
            {t('landing.forParents.subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              to="/demo"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold text-purple-600 bg-white rounded-xl hover:bg-gray-50 transition-all"
            >
              {t('landing.forParents.seeHow')}
              <ArrowRight className="h-5 w-5" />
            </Link>
            <a
              href="mailto:support@edunote-dz.com"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold text-white bg-purple-700 rounded-xl hover:bg-purple-800 transition-all border-2 border-white"
            >
              {t('landing.forParents.recommend')}
            </a>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('landing.forParents.knowEverything')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('landing.forParents.knowDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="p-6 bg-white rounded-2xl border-2 border-gray-100 hover:border-purple-300 hover:shadow-xl transition-all"
              >
                <div className="h-12 w-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-purple-50 to-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            {t('landing.forParents.yourAdvantages')}
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            {advantages.map((advantage, index) => (
              <div
                key={index}
                className="p-6 bg-white rounded-2xl border-2 border-purple-100"
              >
                <h3 className="text-xl font-bold text-purple-600 mb-3">{advantage.title}</h3>
                <p className="text-gray-700">{advantage.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-900">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-6">
            {t('landing.forParents.participate')}
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            {t('landing.forParents.participateDesc')}
          </p>
          <a
            href="mailto:support@edunote-dz.com"
            className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold text-gray-900 bg-white rounded-xl hover:bg-gray-100 transition-all"
          >
            {t('landing.forParents.recommend')}
            <ArrowRight className="h-5 w-5" />
          </a>
        </div>
      </section>
    </div>
  );
}
