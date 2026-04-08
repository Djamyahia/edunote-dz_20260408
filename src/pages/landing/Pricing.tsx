import { Link } from 'react-router-dom';
import { DollarSign, Gift, CheckCircle, ArrowRight, Mail, Shield, Sparkles } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';

export default function Pricing() {
  const { t } = useI18n();

  const features = [
    t('landing.pricing.features.unlimitedUsers'),
    t('landing.pricing.features.allFeatures'),
    t('landing.pricing.features.prioritySupport'),
    t('landing.pricing.features.teamTraining'),
    t('landing.pricing.features.freeUpdates'),
    t('landing.pricing.features.secureHosting'),
    t('landing.pricing.features.autoBackups'),
    t('landing.pricing.features.pdfBulletins'),
    t('landing.pricing.features.messaging'),
    t('landing.pricing.features.advancedStats'),
    t('landing.pricing.features.bilingual'),
    t('landing.pricing.features.mobileDesktop')
  ];

  return (
    <div className="min-h-screen bg-white pt-16">
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <DollarSign className="h-16 w-16 mx-auto mb-6" />
          <h1 className="text-5xl font-bold mb-6">{t('landing.pricing.title')}</h1>
          <p className="text-xl text-blue-100 max-w-3xl mx-auto">
            {t('landing.pricing.subtitle')}
          </p>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-green-50 to-white">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-3xl border-4 border-green-400 p-10 shadow-2xl">
            <div className="text-center mb-8">
              <Gift className="h-16 w-16 text-green-600 mx-auto mb-4" />
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-800 rounded-full font-semibold mb-4">
                <Sparkles className="h-5 w-5" />
                {t('landing.pricing.launchOffer')}
              </div>
              <h2 className="text-4xl font-bold text-gray-900 mb-2">
                {t('landing.pricing.firstTrimester')}
              </h2>
              <p className="text-6xl font-bold text-green-600 mb-4">
                {t('landing.pricing.free')}
              </p>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-8">
                {t('landing.pricing.offerDesc')}
              </p>
              <a
                href="mailto:support@edunote-dz.com"
                className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold text-white bg-green-600 rounded-xl hover:bg-green-700 transition-all"
              >
                {t('landing.pricing.takeOffer')}
                <ArrowRight className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mt-12">
            <div className="text-center p-6 bg-white rounded-2xl border-2 border-gray-200">
              <Shield className="h-12 w-12 text-blue-600 mx-auto mb-3" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {t('landing.pricing.advantages.noCommitment')}
              </h3>
              <p className="text-gray-600">
                {t('landing.pricing.advantages.noCommitmentDesc')}
              </p>
            </div>
            <div className="text-center p-6 bg-white rounded-2xl border-2 border-gray-200">
              <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-3" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {t('landing.pricing.advantages.freeSetup')}
              </h3>
              <p className="text-gray-600">
                {t('landing.pricing.advantages.freeSetupDesc')}
              </p>
            </div>
            <div className="text-center p-6 bg-white rounded-2xl border-2 border-gray-200">
              <DollarSign className="h-12 w-12 text-orange-600 mx-auto mb-3" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {t('landing.pricing.advantages.customPricing')}
              </h3>
              <p className="text-gray-600">
                {t('landing.pricing.advantages.customDesc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('landing.pricing.allFeatures')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('landing.pricing.allFeaturesDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {features.map((feature, index) => (
              <div
                key={index}
                className="flex items-start gap-3 p-4 bg-white rounded-xl border border-gray-200"
              >
                <CheckCircle className="h-6 w-6 text-blue-600 flex-shrink-0 mt-0.5" />
                <span className="text-gray-700 font-medium">{feature}</span>
              </div>
            ))}
          </div>

          <div className="mt-12 p-8 bg-gradient-to-br from-gray-50 to-white rounded-2xl border-2 border-gray-200">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              {t('landing.pricing.personalizedPricing')}
            </h3>
            <p className="text-lg text-gray-700 mb-4">
              {t('landing.pricing.pricingDesc')}
            </p>
            <p className="text-gray-600">
              {t('landing.pricing.contactForQuote')}
            </p>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-600 to-blue-800">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-6">
            {t('landing.pricing.readyToStart')}
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            {t('landing.pricing.readyDesc')}
          </p>
          <a
            href="mailto:support@edunote-dz.com"
            className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold text-blue-600 bg-white rounded-xl hover:bg-gray-50 transition-all"
          >
            <Mail className="h-5 w-5" />
            {t('landing.pricing.requestQuote')}
          </a>
        </div>
      </section>
    </div>
  );
}
