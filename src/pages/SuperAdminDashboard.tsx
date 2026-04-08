import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  School,
  Users,
  GraduationCap,
  UserCog,
  BookOpen,
  TrendingUp,
  Calendar,
  Building,
  Settings,
  LogOut,
  Globe,
  Clock
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';

interface GlobalStats {
  total_schools: number;
  total_users: number;
  total_students: number;
  total_teachers: number;
  total_parents: number;
  total_admins: number;
  active_school_years: number;
  total_classes: number;
}

export default function SuperAdminDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const [stats, setStats] = useState<GlobalStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!user || user.role !== 'super_admin') {
      navigate('/schools');
      return;
    }

    loadStats();
    loadPendingCount();
  }, [user, navigate]);

  const loadStats = async () => {
    try {
      if (!user?.id) return;

      const { data, error } = await supabase.rpc('super_admin_get_global_stats', {
        p_user_id: user.id
      });

      if (error) throw error;
      setStats(data);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPendingCount = async () => {
    try {
      const { count, error } = await supabase
        .from('pending_schools')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      if (error) throw error;
      setPendingCount(count || 0);
    } catch (error) {
      console.error('Error loading pending count:', error);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/schools');
  };

  const statCards = stats ? [
    {
      title: t('superAdmin.stats.totalSchools'),
      value: stats.total_schools,
      icon: School,
      color: 'blue',
      bgColor: 'bg-blue-50',
      iconColor: 'text-blue-600'
    },
    {
      title: t('superAdmin.stats.totalUsers'),
      value: stats.total_users,
      icon: Users,
      color: 'purple',
      bgColor: 'bg-purple-50',
      iconColor: 'text-purple-600'
    },
    {
      title: t('superAdmin.stats.totalStudents'),
      value: stats.total_students,
      icon: GraduationCap,
      color: 'green',
      bgColor: 'bg-green-50',
      iconColor: 'text-green-600'
    },
    {
      title: t('superAdmin.stats.totalTeachers'),
      value: stats.total_teachers,
      icon: UserCog,
      color: 'amber',
      bgColor: 'bg-amber-50',
      iconColor: 'text-amber-600'
    },
    {
      title: t('superAdmin.stats.totalParents'),
      value: stats.total_parents,
      icon: Users,
      color: 'pink',
      bgColor: 'bg-pink-50',
      iconColor: 'text-pink-600'
    },
    {
      title: t('superAdmin.stats.totalAdmins'),
      value: stats.total_admins,
      icon: Settings,
      color: 'red',
      bgColor: 'bg-red-50',
      iconColor: 'text-red-600'
    },
    {
      title: t('superAdmin.stats.activeSchoolYears'),
      value: stats.active_school_years,
      icon: Calendar,
      color: 'cyan',
      bgColor: 'bg-cyan-50',
      iconColor: 'text-cyan-600'
    },
    {
      title: t('superAdmin.stats.totalClasses'),
      value: stats.total_classes,
      icon: BookOpen,
      color: 'indigo',
      bgColor: 'bg-indigo-50',
      iconColor: 'text-indigo-600'
    }
  ] : [];

  const menuItems = [
    {
      icon: Clock,
      label: t('superAdmin.menu.pendingSchools'),
      path: '/super-admin/pending-schools',
      color: 'text-orange-600',
      badge: pendingCount
    },
    {
      icon: School,
      label: t('superAdmin.menu.schools'),
      path: '/super-admin/schools',
      color: 'text-blue-600'
    },
    {
      icon: Users,
      label: t('superAdmin.menu.users'),
      path: '/super-admin/users',
      color: 'text-purple-600'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-orange-600 to-amber-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                <Building className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">EduNote</h1>
                <p className="text-xs text-orange-100">{t('superAdmin.title')}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-0.5 bg-white/20 rounded-lg p-0.5">
                <button
                  onClick={() => setLanguage('fr')}
                  className={`px-2 py-1 text-xs font-medium rounded-md transition-all ${
                    language === 'fr'
                      ? 'bg-white text-orange-600 shadow-sm'
                      : 'text-white hover:text-orange-100'
                  }`}
                >
                  FR
                </button>
                <button
                  onClick={() => setLanguage('ar')}
                  className={`px-2 py-1 text-xs font-medium rounded-md transition-all ${
                    language === 'ar'
                      ? 'bg-white text-orange-600 shadow-sm'
                      : 'text-white hover:text-orange-100'
                  }`}
                >
                  AR
                </button>
              </div>

              <div className="flex items-center gap-2 px-3 py-2 bg-white/10 rounded-lg">
                <UserCog className="w-4 h-4 text-white" />
                <span className="text-sm text-white font-medium">
                  {user?.first_name} {user?.last_name}
                </span>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-white"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm">{t('common.logout')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('superAdmin.dashboard.title')}</h2>
          <p className="text-gray-600">{t('superAdmin.dashboard.subtitle')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((card, index) => (
            <div
              key={index}
              className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 ${card.bgColor} rounded-lg flex items-center justify-center`}>
                  <card.icon className={`w-6 h-6 ${card.iconColor}`} />
                </div>
                <TrendingUp className="w-4 h-4 text-gray-400" />
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">{card.value}</div>
              <div className="text-sm text-gray-600">{card.title}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {menuItems.map((item, index) => (
            <button
              key={index}
              onClick={() => navigate(item.path)}
              className="bg-white rounded-xl shadow-sm p-8 hover:shadow-md transition-all hover:scale-[1.02] text-left relative"
            >
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gray-50 rounded-xl flex items-center justify-center">
                  <item.icon className={`w-8 h-8 ${item.color}`} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-1">{item.label}</h3>
                  <p className="text-sm text-gray-600">{t('superAdmin.dashboard.manage')} {item.label.toLowerCase()}</p>
                </div>
              </div>
              {item.badge !== undefined && item.badge > 0 && (
                <div className="absolute top-4 right-4 bg-orange-600 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                  {item.badge}
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
