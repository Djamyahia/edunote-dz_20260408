import { Mail, Send, Gift, CheckCircle, ArrowRight } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';

export default function Contact() {
  const { t } = useI18n();

  const offers = [
    t('landing.contact.offers.freeTrimester'),
    t('landing.contact.offers.schoolConfig'),
    t('landing.contact.offers.teamTraining'),
    t('landing.contact.offers.techSupport'),
    t('landing.contact.offers.noCommitment'),
    t('landing.contact.offers.allFeatures')
  ];

  return (
    <div className="min-h-screen bg-white pt-16">
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <Mail className="h-16 w-16 mx-auto mb-6" />
          <h1 className="text-5xl font-bold mb-6">{t('landing.contact.title')}</h1>
          <p className="text-xl text-blue-100 max-w-3xl mx-auto">
            {t('landing.contact.subtitle')}
          </p>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12">
            <div>
              <div className="bg-gradient-to-br from-green-50 to-white p-8 rounded-3xl border-2 border-green-200 mb-8">
                <Gift className="h-12 w-12 text-green-600 mb-4" />
                <h2 className="text-3xl font-bold text-gray-900 mb-4">
                  {t('landing.contact.specialOffer')}
                </h2>
                <p className="text-xl text-gray-700 mb-6">
                  {t('landing.contact.offerDesc')}
                </p>
                <div className="space-y-3">
                  {offers.map((offer, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700 font-medium">{offer}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="bg-white p-8 rounded-3xl border-2 border-gray-200 shadow-lg">
                <h2 className="text-3xl font-bold text-gray-900 mb-6">
                  {t('landing.contact.howToContact')}
                </h2>

                <div className="space-y-6 mb-8">
                  <div className="flex items-start gap-4 p-6 bg-blue-50 rounded-2xl">
                    <div className="h-12 w-12 bg-blue-600 text-white rounded-xl flex items-center justify-center flex-shrink-0">
                      <Mail className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">{t('landing.contact.email')}</h3>
                      <a
                        href="mailto:support@edunote-dz.com"
                        className="text-blue-600 hover:text-blue-700 font-medium text-lg"
                      >
                        support@edunote-dz.com
                      </a>
                      <p className="text-gray-600 text-sm mt-1">
                        {t('landing.contact.responseTime')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-white p-6 rounded-2xl border border-blue-200">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">
                    {t('landing.contact.inMessage')}
                  </h3>
                  <ul className="space-y-3 text-gray-700">
                    <li className="flex items-start gap-2">
                      <Send className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <span>{t('landing.contact.schoolName')}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Send className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <span>{t('landing.contact.cityWilaya')}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Send className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <span>{t('landing.contact.studentCount')}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Send className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <span>{t('landing.contact.phoneNumber')}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Send className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <span>{t('landing.contact.startDate')}</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-8 p-6 bg-gray-50 rounded-2xl">
                  <p className="text-gray-700">
                    <strong className="text-gray-900">{t('landing.contact.ourCommitment')}</strong> {t('landing.contact.commitmentText')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-600 to-blue-800">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-6">
            {t('landing.contact.readyToModernize')}
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            {t('landing.contact.readyDesc')}
          </p>
          <a
            href="mailto:support@edunote-dz.com"
            className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold text-blue-600 bg-white rounded-xl hover:bg-gray-50 transition-all transform hover:scale-105 shadow-lg"
          >
            <Mail className="h-5 w-5" />
            support@edunote-dz.com
          </a>
        </div>
      </section>
    </div>
  );
}
