import { BookOpen, Users, GraduationCap, FileText, MessageSquare, BarChart3, Calendar, ClipboardList } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';

export default function Tutorial() {
  const { t } = useI18n();

  const features = [
    {
      icon: Users,
      title: t('landing.tutorial.features.userManagement.title'),
      description: t('landing.tutorial.features.userManagement.desc'),
      steps: [
        t('landing.tutorial.features.userManagement.steps.0'),
        t('landing.tutorial.features.userManagement.steps.1'),
        t('landing.tutorial.features.userManagement.steps.2'),
        t('landing.tutorial.features.userManagement.steps.3')
      ]
    },
    {
      icon: Calendar,
      title: t('landing.tutorial.features.schedules.title'),
      description: t('landing.tutorial.features.schedules.desc'),
      steps: [
        t('landing.tutorial.features.schedules.steps.0'),
        t('landing.tutorial.features.schedules.steps.1'),
        t('landing.tutorial.features.schedules.steps.2'),
        t('landing.tutorial.features.schedules.steps.3')
      ]
    },
    {
      icon: ClipboardList,
      title: t('landing.tutorial.features.gradeManagement.title'),
      description: t('landing.tutorial.features.gradeManagement.desc'),
      steps: [
        t('landing.tutorial.features.gradeManagement.steps.0'),
        t('landing.tutorial.features.gradeManagement.steps.1'),
        t('landing.tutorial.features.gradeManagement.steps.2'),
        t('landing.tutorial.features.gradeManagement.steps.3')
      ]
    },
    {
      icon: FileText,
      title: t('landing.tutorial.features.reportCards.title'),
      description: t('landing.tutorial.features.reportCards.desc'),
      steps: [
        t('landing.tutorial.features.reportCards.steps.0'),
        t('landing.tutorial.features.reportCards.steps.1'),
        t('landing.tutorial.features.reportCards.steps.2'),
        t('landing.tutorial.features.reportCards.steps.3')
      ]
    },
    {
      icon: MessageSquare,
      title: t('landing.tutorial.features.communication.title'),
      description: t('landing.tutorial.features.communication.desc'),
      steps: [
        t('landing.tutorial.features.communication.steps.0'),
        t('landing.tutorial.features.communication.steps.1'),
        t('landing.tutorial.features.communication.steps.2'),
        t('landing.tutorial.features.communication.steps.3')
      ]
    },
    {
      icon: BarChart3,
      title: t('landing.tutorial.features.statistics.title'),
      description: t('landing.tutorial.features.statistics.desc'),
      steps: [
        t('landing.tutorial.features.statistics.steps.0'),
        t('landing.tutorial.features.statistics.steps.1'),
        t('landing.tutorial.features.statistics.steps.2'),
        t('landing.tutorial.features.statistics.steps.3')
      ]
    }
  ];

  const setupSteps = [
    {
      title: t('landing.tutorial.steps.initialConfig'),
      description: t('landing.tutorial.steps.initialDesc')
    },
    {
      title: t('landing.tutorial.steps.dataImport'),
      description: t('landing.tutorial.steps.dataDesc')
    },
    {
      title: t('landing.tutorial.steps.training'),
      description: t('landing.tutorial.steps.trainingDesc')
    },
    {
      title: t('landing.tutorial.steps.launch'),
      description: t('landing.tutorial.steps.launchDesc')
    }
  ];

  const additionalFeatures = [
    {
      title: t('landing.tutorial.additional.absenceManagement'),
      description: t('landing.tutorial.additional.absenceDesc')
    },
    {
      title: t('landing.tutorial.additional.homeworkManagement'),
      description: t('landing.tutorial.additional.homeworkDesc')
    },
    {
      title: t('landing.tutorial.additional.multilingual'),
      description: t('landing.tutorial.additional.multilingualDesc')
    },
    {
      title: t('landing.tutorial.additional.schoolYears'),
      description: t('landing.tutorial.additional.schoolYearsDesc')
    },
    {
      title: t('landing.tutorial.additional.pdfReports'),
      description: t('landing.tutorial.additional.pdfDesc')
    },
    {
      title: t('landing.tutorial.additional.mobileAccess'),
      description: t('landing.tutorial.additional.mobileDesc')
    }
  ];

  return (
    <div className="min-h-screen bg-white pt-16">
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <BookOpen className="h-16 w-16 mx-auto mb-6" />
          <h1 className="text-5xl font-bold mb-6">{t('landing.tutorial.title')}</h1>
          <p className="text-xl text-blue-100 max-w-3xl mx-auto">
            {t('landing.tutorial.subtitle')}
          </p>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center text-gray-900 mb-4">
            {t('landing.tutorial.setupProcess')}
          </h2>
          <p className="text-xl text-center text-gray-600 mb-12">
            {t('landing.tutorial.setupDesc')}
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {setupSteps.map((step, index) => (
              <div key={index} className="text-center">
                <div className="h-16 w-16 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {index + 1}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{step.title}</h3>
                <p className="text-gray-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-16">
          {features.map((feature, index) => (
            <div key={index} className={`flex flex-col ${index % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'} gap-8 items-center`}>
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-4">
                  <div className="h-14 w-14 bg-blue-100 rounded-xl flex items-center justify-center">
                    <feature.icon className="h-7 w-7 text-blue-600" />
                  </div>
                  <h3 className="text-3xl font-bold text-gray-900">{feature.title}</h3>
                </div>
                <p className="text-lg text-gray-600 mb-6">{feature.description}</p>
                <ul className="space-y-3">
                  {feature.steps.map((step, stepIndex) => (
                    <li key={stepIndex} className="flex items-start gap-3">
                      <span className="h-6 w-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                        {stepIndex + 1}
                      </span>
                      <span className="text-gray-700">{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex-1 bg-gradient-to-br from-blue-50 to-white p-8 rounded-2xl border-2 border-blue-100">
                <div className="aspect-video bg-white rounded-xl shadow-lg flex items-center justify-center">
                  <feature.icon className="h-24 w-24 text-gray-300" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center text-gray-900 mb-12">
            {t('landing.tutorial.additionalFeatures')}
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {additionalFeatures.map((feature, index) => (
              <div key={index} className="p-6 bg-white rounded-2xl border-2 border-gray-200">
                <h3 className="text-xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-600 to-blue-800">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-6">
            {t('landing.tutorial.readyToDiscover')}
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            {t('landing.tutorial.readyDesc')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="mailto:support@edunote-dz.com"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold text-blue-600 bg-white rounded-xl hover:bg-gray-50 transition-all"
            >
              {t('landing.tutorial.requestDemo')}
            </a>
            <a
              href="mailto:support@edunote-dz.com"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold text-white bg-blue-700 rounded-xl hover:bg-blue-800 transition-all border-2 border-white"
            >
              {t('landing.tutorial.contactUs')}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
