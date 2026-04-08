import { School, GraduationCap, Heart, BookOpen, TrendingUp, Clock, Users, Shield, Smartphone, CheckCircle, BarChart3, Sparkles, ClipboardList, FileX, MessageSquare, Eye, Bell, MessageCircle, Target, Calendar, FileText, Smile, Globe, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../hooks/useI18n';

export default function Advantages() {
  const { t } = useI18n();

  const profiles = [
    {
      icon: School,
      title: t('landing.advantages.profiles.schools'),
      color: 'blue',
      advantages: [
        {
          icon: TrendingUp,
          title: t('landing.advantages.schoolAdvantages.costReduction'),
          description: t('landing.advantages.schoolAdvantages.costDesc')
        },
        {
          icon: Clock,
          title: t('landing.advantages.schoolAdvantages.timeGain'),
          description: t('landing.advantages.schoolAdvantages.timeDesc')
        },
        {
          icon: BarChart3,
          title: t('landing.advantages.schoolAdvantages.overview'),
          description: t('landing.advantages.schoolAdvantages.overviewDesc')
        },
        {
          icon: Sparkles,
          title: t('landing.advantages.schoolAdvantages.modernImage'),
          description: t('landing.advantages.schoolAdvantages.imageDesc')
        },
        {
          icon: CheckCircle,
          title: t('landing.advantages.schoolAdvantages.compliance'),
          description: t('landing.advantages.schoolAdvantages.complianceDesc')
        },
        {
          icon: Shield,
          title: t('landing.advantages.schoolAdvantages.dataSecurity'),
          description: t('landing.advantages.schoolAdvantages.securityDesc')
        }
      ]
    },
    {
      icon: GraduationCap,
      title: t('landing.advantages.profiles.teachers'),
      color: 'green',
      advantages: [
        {
          icon: ClipboardList,
          title: t('landing.advantages.teacherAdvantages.simpleEntry'),
          description: t('landing.advantages.teacherAdvantages.entryDesc')
        },
        {
          icon: FileX,
          title: t('landing.advantages.teacherAdvantages.noPaper'),
          description: t('landing.advantages.teacherAdvantages.paperDesc')
        },
        {
          icon: MessageSquare,
          title: t('landing.advantages.teacherAdvantages.easyCommunication'),
          description: t('landing.advantages.teacherAdvantages.commDesc')
        },
        {
          icon: BarChart3,
          title: t('landing.advantages.teacherAdvantages.instantStats'),
          description: t('landing.advantages.teacherAdvantages.statsDesc')
        },
        {
          icon: Clock,
          title: t('landing.advantages.teacherAdvantages.absenceManagement'),
          description: t('landing.advantages.teacherAdvantages.absenceDesc')
        },
        {
          icon: Smartphone,
          title: t('landing.advantages.teacherAdvantages.mobileAccess'),
          description: t('landing.advantages.teacherAdvantages.mobileDesc')
        }
      ]
    },
    {
      icon: Heart,
      title: t('landing.advantages.profiles.parents'),
      color: 'purple',
      advantages: [
        {
          icon: Eye,
          title: t('landing.advantages.parentAdvantages.realTimeTracking'),
          description: t('landing.advantages.parentAdvantages.trackingDesc')
        },
        {
          icon: Bell,
          title: t('landing.advantages.parentAdvantages.instantNotifications'),
          description: t('landing.advantages.parentAdvantages.notifDesc')
        },
        {
          icon: Eye,
          title: t('landing.advantages.parentAdvantages.totalTransparency'),
          description: t('landing.advantages.parentAdvantages.transparencyDesc')
        },
        {
          icon: MessageCircle,
          title: t('landing.advantages.parentAdvantages.directCommunication'),
          description: t('landing.advantages.parentAdvantages.commDesc')
        },
        {
          icon: TrendingUp,
          title: t('landing.advantages.parentAdvantages.anticipation'),
          description: t('landing.advantages.parentAdvantages.anticipationDesc')
        },
        {
          icon: Clock,
          title: t('landing.advantages.parentAdvantages.availability247'),
          description: t('landing.advantages.parentAdvantages.availabilityDesc')
        }
      ]
    },
    {
      icon: BookOpen,
      title: t('landing.advantages.profiles.students'),
      color: 'orange',
      advantages: [
        {
          icon: Target,
          title: t('landing.advantages.studentAdvantages.autonomy'),
          description: t('landing.advantages.studentAdvantages.autonomyDesc')
        },
        {
          icon: Calendar,
          title: t('landing.advantages.studentAdvantages.organization'),
          description: t('landing.advantages.studentAdvantages.organizationDesc')
        },
        {
          icon: TrendingUp,
          title: t('landing.advantages.studentAdvantages.progressTracking'),
          description: t('landing.advantages.studentAdvantages.progressDesc')
        },
        {
          icon: FileText,
          title: t('landing.advantages.studentAdvantages.digitalBulletins'),
          description: t('landing.advantages.studentAdvantages.bulletinsDesc')
        },
        {
          icon: Smile,
          title: t('landing.advantages.studentAdvantages.simpleInterface'),
          description: t('landing.advantages.studentAdvantages.interfaceDesc')
        },
        {
          icon: Smartphone,
          title: t('landing.advantages.studentAdvantages.mobileFirst'),
          description: t('landing.advantages.studentAdvantages.mobileDesc')
        }
      ]
    }
  ];

  const globalAdvantages = [
    {
      icon: Clock,
      title: t('landing.advantages.global.massiveTimeGain'),
      description: t('landing.advantages.global.timeDesc')
    },
    {
      icon: TrendingUp,
      title: t('landing.advantages.global.resultsImprovement'),
      description: t('landing.advantages.global.resultsDesc')
    },
    {
      icon: Users,
      title: t('landing.advantages.global.betterCommunication'),
      description: t('landing.advantages.global.commDesc')
    },
    {
      icon: Shield,
      title: t('landing.advantages.global.securityReliability'),
      description: t('landing.advantages.global.securityDesc')
    },
    {
      icon: Smartphone,
      title: t('landing.advantages.global.accessibleEverywhere'),
      description: t('landing.advantages.global.accessDesc')
    }
  ];

  const algerianFeatures = [
    {
      icon: CheckCircle,
      title: t('landing.advantages.algerian.compliance'),
      description: t('landing.advantages.algerian.complianceDesc')
    },
    {
      icon: Globe,
      title: t('landing.advantages.algerian.bilingualInterface'),
      description: t('landing.advantages.algerian.bilingualDesc')
    },
    {
      icon: MapPin,
      title: t('landing.advantages.algerian.localContext'),
      description: t('landing.advantages.algerian.localDesc')
    },
    {
      icon: Users,
      title: t('landing.advantages.algerian.localSupport'),
      description: t('landing.advantages.algerian.supportDesc')
    }
  ];

  const getColorClass = (color: string, type: 'bg' | 'text' | 'border') => {
    const classes = {
      blue: { bg: 'bg-blue-100', text: 'text-blue-600', border: 'border-blue-100' },
      green: { bg: 'bg-green-100', text: 'text-green-600', border: 'border-green-100' },
      purple: { bg: 'bg-purple-100', text: 'text-purple-600', border: 'border-purple-100' },
      orange: { bg: 'bg-orange-100', text: 'text-orange-600', border: 'border-orange-100' }
    };
    return classes[color as keyof typeof classes]?.[type] || classes.blue[type];
  };

  return (
    <div className="min-h-screen bg-white pt-16">
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-5xl font-bold mb-6">{t('landing.advantages.title')}</h1>
          <p className="text-xl text-blue-100 max-w-3xl mx-auto">
            {t('landing.advantages.subtitle')}
          </p>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('landing.advantages.advantagesForEveryone')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('landing.advantages.advantagesDesc')}
            </p>
          </div>

          <div className="space-y-20">
            {profiles.map((profile, profileIndex) => (
              <div key={profileIndex}>
                <div className="flex items-center gap-4 mb-8">
                  <div className={`h-16 w-16 ${getColorClass(profile.color, 'bg')} rounded-2xl flex items-center justify-center`}>
                    <profile.icon className={`h-8 w-8 ${getColorClass(profile.color, 'text')}`} />
                  </div>
                  <h3 className="text-3xl font-bold text-gray-900">{profile.title}</h3>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {profile.advantages.map((advantage, advIndex) => (
                    <div
                      key={advIndex}
                      className={`p-6 bg-white rounded-2xl border-2 ${getColorClass(profile.color, 'border')} hover:shadow-lg transition-all`}
                    >
                      <div className={`h-12 w-12 ${getColorClass(profile.color, 'bg')} rounded-xl flex items-center justify-center mb-4`}>
                        <advantage.icon className={`h-6 w-6 ${getColorClass(profile.color, 'text')}`} />
                      </div>
                      <h4 className="text-xl font-bold text-gray-900 mb-2">{advantage.title}</h4>
                      <p className="text-gray-600">{advantage.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 to-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('landing.advantages.globalAdvantages')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('landing.advantages.globalDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {globalAdvantages.map((advantage, index) => (
              <div
                key={index}
                className="p-8 bg-white rounded-2xl border-2 border-gray-200 hover:shadow-xl transition-all"
              >
                <div className="h-14 w-14 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
                  <advantage.icon className="h-7 w-7 text-blue-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">{advantage.title}</h3>
                <p className="text-gray-600">{advantage.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {t('landing.advantages.algerianSolution')}
            </h2>
            <p className="text-xl text-gray-600">
              {t('landing.advantages.algerianDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {algerianFeatures.map((feature, index) => (
              <div
                key={index}
                className="p-8 bg-gradient-to-br from-green-50 to-white rounded-2xl border-2 border-green-200"
              >
                <div className="h-14 w-14 bg-green-100 rounded-xl flex items-center justify-center mb-4">
                  <feature.icon className="h-7 w-7 text-green-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-700">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-600 to-blue-800">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-6">
            {t('landing.advantages.readyToBenefit')}
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            {t('landing.advantages.benefitDesc')}
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-8 py-4 text-lg font-semibold text-blue-600 bg-white rounded-xl hover:bg-gray-50 transition-all"
          >
            {t('landing.advantages.startNow')}
          </Link>
        </div>
      </section>
    </div>
  );
}
