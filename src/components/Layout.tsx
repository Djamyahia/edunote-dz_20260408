import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from 'react-router-dom';
import ChildSelector from './ChildSelector';
import ImpersonationBanner from './ImpersonationBanner';
import { BarChart3 } from 'lucide-react';
import SchoolYears from './pages/schoolyear';
import { getEffectiveRole } from '../lib/impersonation';


import {
  LayoutDashboard,
  BookOpen,
  Users,
  GraduationCap,
  Calendar,
  FileText,
  MessageSquare,
  Settings,
  LogOut,
  Globe,
  ChevronRight,
  Bell,
  User,
  X,
  Megaphone,
  Menu,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
  reference_id?: string;
}

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isRTL = i18n.language === 'ar';
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [impersonationSchool, setImpersonationSchool] = useState<any>(null);

  useEffect(() => {
    const isImpersonating = localStorage.getItem('impersonation_mode') === 'true';
    if (isImpersonating) {
      const school = localStorage.getItem('impersonation_school');
      if (school) {
        setImpersonationSchool(JSON.parse(school));
      }
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadNotifications();
      const interval = setInterval(loadNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  useEffect(() => {
    if (location.pathname === '/messages') {
      markNotificationsByTypeAsRead('message');
    } else if (location.pathname === '/announcements' || location.pathname === '/communications') {
      markNotificationsByTypeAsRead('announcement');
    }
  }, [location.pathname]);

  const loadNotifications = async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (data) {
        setNotifications(data);
        setUnreadCount(data.filter(n => !n.read).length);
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      setNotifications(notifications.map(n =>
        n.id === notificationId ? { ...n, read: true } : n
      ));
      setUnreadCount(Math.max(0, unreadCount - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user!.id)
        .eq('read', false);

      setNotifications(notifications.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const markNotificationsByTypeAsRead = async (type: string) => {
    if (!user) return;

    try {
      const unreadOfType = notifications.filter(n => !n.read && n.type === type);
      if (unreadOfType.length === 0) return;

      await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('type', type)
        .eq('read', false);

      setNotifications(notifications.map(n =>
        n.type === type ? { ...n, read: true } : n
      ));
      setUnreadCount(notifications.filter(n => !n.read && n.type !== type).length);
    } catch (error) {
      console.error('Error marking notifications as read:', error);
    }
  };

  const toggleLanguage = () => {
    const newLang = i18n.language === 'fr' ? 'ar' : 'fr';
    i18n.changeLanguage(newLang);
    localStorage.setItem('language', newLang);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleExitImpersonation = () => {
    localStorage.removeItem('impersonation_mode');
    localStorage.removeItem('impersonation_school');
    localStorage.removeItem('edunote_selected_school');
    setImpersonationSchool(null);
    navigate('/super-admin');
  };

  const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard') },

  


  { path: '/attendance', icon: Users, label: t('nav.attendance'), roles: ['teacher'] },

  { path: '/absences', icon: Users, label: t('nav.absences'), roles: ['student', 'parent', 'admin'] },

  { path: '/students', icon: GraduationCap, label: t('nav.students'), roles: ['admin', 'teacher'] },

  { path: '/teachers', icon: Users, label: t('nav.teachers'), roles: ['admin'] },

  { path: '/classes', icon: BookOpen, label: t('nav.classes'), roles: ['admin'] },
  { path: '/default-subjects', icon: BookOpen, label: t('defaultSubjects.title'), roles: ['admin'] },

  { path: '/schedule', icon: Calendar, label: t('nav.schedule') },

  { path: '/messages', icon: MessageSquare, label: t('messages.title') },


  { path: '/report-cards', icon: FileText, label: t('reportCards.title'), roles: ['student', 'parent', 'teacher'] },
  { path: '/grade-management', icon: BarChart3, label: t('grades.management'), roles: ['teacher'] },


  { path: '/bulletin-settings', icon: FileText, label: t('bulletinSettings.title'), roles: ['admin'] },

  
  { path: '/communications', icon: Megaphone, label: t('communications.title') },
  


  { path: '/account-management', icon: FileText, label: t('accounts.title'), roles: ['admin']},
  
  
  { path: '/school-years', icon: Calendar, label: t('schoolYears.title'), roles: ['admin'] },

  { path: '/school-settings', icon: Settings, label: t('schoolSettings.title'), roles: ['admin'] },
  { path: '/profile', icon: Settings, label: t('profile.title') },



];


  const effectiveRole = getEffectiveRole(user);
  const filteredNavItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(effectiveRole || '')
  );

  const isActive = (path: string) => location.pathname === path;

  const getUnreadCountForPath = (path: string) => {
    if (path === '/announcements' || path === '/communications') {
      return notifications.filter(n => !n.read && n.type === 'announcement').length;
    }
    if (path === '/messages') {
      return notifications.filter(n => !n.read && n.type === 'message').length;
    }
    if (path === '/absences') {
      return notifications.filter(n => !n.read && (n.type === 'absence' || n.type === 'attendance')).length;
    }
    return 0;
  };

  return (
    <div className="min-h-screen bg-gray-50" dir={isRTL ? 'rtl' : 'ltr'}>
      {impersonationSchool && (
        <ImpersonationBanner
          schoolName={isRTL && impersonationSchool.name_ar ? impersonationSchool.name_ar : impersonationSchool.name}
          onExit={handleExitImpersonation}
        />
      )}

      <div className="flex">
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

      <aside
        className={`fixed top-0 ${
          isRTL ? 'right-0' : 'left-0'
        } h-screen w-64 bg-slate-900 text-white flex flex-col shadow-2xl z-50 transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : isRTL ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">EduNote</h1>
              <p className="text-xs text-slate-400">{t(`roles.${user?.role}`)}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            const unreadCount = getUnreadCountForPath(item.path);
            const hasUnread = unreadCount > 0;

            return (
              <button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 relative ${
                  active
                    ? 'bg-blue-600 text-white shadow-lg'
                    : hasUnread
                    ? 'text-white bg-red-600/20 border-2 border-red-500 hover:bg-red-600/30'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                } ${isRTL ? 'flex-row-reverse' : ''}`}
              >
                <Icon className="w-5 h-5" />
                <span className="flex-1 text-sm font-medium text-left">{item.label}</span>
                {hasUnread && (
                  <span className="min-w-[20px] h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1.5">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
                {active && !hasUnread && (
                  <ChevronRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            onClick={toggleLanguage}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
          >
            <Globe className="w-5 h-5" />
            <span className="text-sm font-medium">
              {i18n.language === 'fr' ? 'العربية' : 'Français'}
            </span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span className="text-sm font-medium">{t('common.logout')}</span>
          </button>
        </div>
      </aside>

      <div className={`flex-1 ${isRTL ? 'lg:mr-64' : 'lg:ml-64'}`}>
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
          {user?.role === 'parent' && <ChildSelector />}
          <div className="px-4 lg:px-8 py-4 flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="hidden md:block">
              <h2 className="text-2xl font-bold text-gray-900">
                {t('common.welcome')}, {user?.first_name}!
              </h2>
              <p className="text-sm text-gray-600">
                {new Date().toLocaleDateString(isRTL ? 'ar-SA' : 'fr-FR', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <Bell className="w-6 h-6" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-lg border border-gray-200 max-h-[500px] overflow-hidden flex flex-col z-50">
                    <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900">{t('notifications.title')}</h3>
                      <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                          <button
                            onClick={markAllAsRead}
                            className="text-xs text-blue-600 hover:text-blue-700"
                          >
                            {t('notifications.markAllAsRead')}
                          </button>
                        )}
                        <button
                          onClick={() => setShowNotifications(false)}
                          className="p-1 hover:bg-gray-100 rounded"
                        >
                          <X className="w-4 h-4 text-gray-500" />
                        </button>
                      </div>
                    </div>

                    <div className="overflow-y-auto flex-1">
                      {notifications.length > 0 ? (
                        notifications.map((notification) => (
                          <div
                            key={notification.id}
                            onClick={() => !notification.read && markAsRead(notification.id)}
                            className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                              !notification.read ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between mb-1">
                              <h4 className={`text-sm font-medium ${!notification.read ? 'text-blue-900' : 'text-gray-900'}`}>
                                {notification.title}
                              </h4>
                              <span className="text-xs text-gray-500 ml-2 whitespace-nowrap">
                                {format(new Date(notification.created_at), 'dd/MM HH:mm')}
                              </span>
                            </div>
                            <p className={`text-sm ${!notification.read ? 'text-blue-700' : 'text-gray-600'}`}>
                              {notification.message}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="p-8 text-center text-gray-500">
                          <Bell className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                          <p>{t('notifications.noNotifications')}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => navigate('/profile')}
                className="flex items-center gap-3 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
              >
                <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                  <User className="w-5 h-5 text-white" />
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-sm font-semibold text-gray-900">
                    {user?.first_name} {user?.last_name}
                  </p>
                  <p className="text-xs text-gray-600">{t(`roles.${user?.role}`)}</p>
                </div>
              </button>
            </div>
          </div>
        </header>

        <main className="p-4 lg:p-8">{children}</main>
      </div>
      </div>
    </div>
  );
}
