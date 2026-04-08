import { Link } from 'react-router-dom';
import { School, Users, TrendingUp, FileText, Clock, Shield, CheckCircle, ArrowRight } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';

export default function ForSchools() {
  const { t } = useI18n();


  const features = [
    {
      icon: Users,
      title: t('landing.forSchools.features.centralManagement'),
      description: t('landing.forSchools.features.centralDesc')
    },
    {
      icon: FileText,
      title: t('landing.forSchools.features.autoBulletins'),
      description: t('landing.forSchools.features.autoBulletinsDesc')
    },
    {
      icon: TrendingUp,
      title: t('landing.forSchools.features.realTimeStats'),
      description: t('landing.forSchools.features.realTimeStatsDesc')
    },
    {
      icon: Clock,
      title: t('landing.forSchools.features.timeGain'),
      description: t('landing.forSchools.features.timeGainDesc')
    },
    {
      icon: Shield,
      title: t('landing.forSchools.features.security'),
      description: t('landing.forSchools.features.securityDesc')
    }
  ];

  const advantages = [
    {
      title: t('landing.forSchools.advantagesList.costReduction'),
      description: t('landing.forSchools.advantagesList.costDesc'),
      impact: t('landing.forSchools.advantagesList.costImpact')
    },
    {
      title: t('landing.forSchools.advantagesList.modernImage'),
      description: t('landing.forSchools.advantagesList.modernDesc'),
      impact: t('landing.forSchools.advantagesList.modernImpact')
    },
    {
      title: t('landing.forSchools.advantagesList.compliance'),
      description: t('landing.forSchools.advantagesList.complianceDesc'),
      impact: t('landing.forSchools.advantagesList.complianceImpact')
    },
    {
      title: t('landing.forSchools.advantagesList.support'),
      description: t('landing.forSchools.advantagesList.supportDesc'),
      impact: t('landing.forSchools.advantagesList.supportImpact')
    }
  ];

  return (
    <div className="min-h-screen bg-white pt-16">
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <School className="h-16 w-16" />
          </div>
          <h1 className="text-5xl font-bold mb-6">{t('landing.forSchools.title')}</h1>
          <p className="text-xl text-blue-100 max-w-3xl mb-8">
            {t('landing.forSchools.subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <a
              href="mailto:support@edunote-dz.com"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold text-blue-600 bg-white rounded-xl hover:bg-gray-50 transition-all"
            >
              {t('landing.forSchools.requestTrial')}
              <ArrowRight className="h-5 w-5" />
            </a>
            <Link
              to="/demo"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold text-white bg-blue-700 rounded-xl hover:bg-blue-800 transition-all border-2 border-white"
            >
              {t('landing.home.seeDemo')}
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('landing.forSchools.mainFeatures')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('landing.forSchools.mainFeaturesDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="p-6 bg-white rounded-2xl border-2 border-gray-100 hover:border-blue-300 hover:shadow-xl transition-all"
              >
                <div className="h-12 w-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 to-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            {t('landing.forSchools.benefits')}
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            {advantages.map((advantage, index) => (
              <div
                key={index}
                className="p-8 bg-white rounded-2xl border-2 border-blue-100"
              >
                <h3 className="text-2xl font-bold text-blue-600 mb-3">{advantage.title}</h3>
                <p className="text-gray-700 mb-4">{advantage.description}</p>
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-blue-600" />
                  <span className="font-semibold text-blue-900">{advantage.impact}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-green-50 border-y-4 border-green-200">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-gray-900 mb-6">
            {t('landing.forSchools.specialOffer')}
          </h2>
          <p className="text-xl text-gray-700 mb-8">
            {t('landing.forSchools.specialOfferDesc')}
          </p>
          <a
            href="mailto:support@edunote-dz.com"
            className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold text-white bg-green-600 rounded-xl hover:bg-green-700 transition-all"
          >
            {t('landing.forSchools.requestTrial')}
            <ArrowRight className="h-5 w-5" />
          </a>
        </div>
      </section>
    </div>
  );
}
