import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  Search,
  Key,
  School,
  Filter,
  Check,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface GlobalUser {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  first_name_ar: string;
  last_name_ar: string;
  role: string;
  is_active: boolean;
  school_id: string;
  school_name: string;
  school_name_ar: string;
  created_at: string;
  last_login: string;
}

export default function SuperAdminUsers() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [users, setUsers] = useState<GlobalUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('');
  const [resetPasswordModal, setResetPasswordModal] = useState<{show: boolean; user: GlobalUser | null; password: string}>({
    show: false,
    user: null,
    password: ''
  });

  useEffect(() => {
    if (!user || user.role !== 'super_admin') {
      navigate('/schools');
      return;
    }

    loadUsers();
  }, [user, navigate]);

  const loadUsers = async () => {
    try {
      if (!user?.id) return;

      const { data, error } = await supabase.rpc('super_admin_get_all_users', {
        p_user_id: user.id
      });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (targetUser: GlobalUser) => {
    const tempPassword = `Temp${Math.random().toString(36).substring(2, 10)}!`;

    try {
      if (!user?.id) return;

      const { data, error } = await supabase.rpc('super_admin_reset_user_password', {
        p_user_id: user.id,
        p_target_user_id: targetUser.id,
        p_new_temp_password: tempPassword
      });

      if (error) throw error;

      setResetPasswordModal({
        show: true,
        user: targetUser,
        password: data.temporary_password
      });

      loadUsers();
    } catch (error) {
      console.error('Error resetting password:', error);
    }
  };

  const roleOptions = ['admin', 'teacher', 'student', 'parent'];
  const schools = Array.from(new Set(users.map(u => u.school_name).filter(Boolean))).sort();

  const filteredUsers = users.filter(u => {
    const matchesSearch =
      u.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.school_name?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = !roleFilter || u.role === roleFilter;
    const matchesSchool = !schoolFilter || u.school_name === schoolFilter;

    return matchesSearch && matchesRole && matchesSchool;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/super-admin')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{t('superAdmin.users.title')}</h1>
              <p className="text-sm text-gray-600">{t('superAdmin.users.subtitle')}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('superAdmin.users.search')}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent appearance-none"
            >
              <option value="">{t('superAdmin.users.allRoles')}</option>
              {roleOptions.map(role => (
                <option key={role} value={role}>{t(`roles.${role}`)}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <School className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={schoolFilter}
              onChange={(e) => setSchoolFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent appearance-none"
            >
              <option value="">{t('superAdmin.users.allSchools')}</option>
              {schools.map(school => (
                <option key={school} value={school}>{school}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('superAdmin.users.table.user')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('superAdmin.users.table.school')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('superAdmin.users.table.role')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('superAdmin.users.table.status')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {t('superAdmin.users.table.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-gray-900">
                          {u.first_name} {u.last_name}
                        </div>
                        <div className="text-sm text-gray-500">{u.username}</div>
                        {u.email && (
                          <div className="text-xs text-gray-400">{u.email}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{u.school_name}</div>
                      {u.school_name_ar && (
                        <div className="text-xs text-gray-500 font-arabic">{u.school_name_ar}</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        u.role === 'admin' ? 'bg-red-100 text-red-800' :
                        u.role === 'teacher' ? 'bg-blue-100 text-blue-800' :
                        u.role === 'student' ? 'bg-green-100 text-green-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {t(`roles.${u.role}`)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {u.is_active ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700">
                          <Check className="w-4 h-4" />
                          {t('common.active')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
                          <X className="w-4 h-4" />
                          {t('common.inactive')}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleResetPassword(u)}
                        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
                      >
                        <Key className="w-4 h-4" />
                        {t('superAdmin.users.resetPassword')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredUsers.length === 0 && (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">{t('superAdmin.users.noUsers')}</p>
            </div>
          )}
        </div>

        <div className="mt-4 text-sm text-gray-600">
          {t('superAdmin.users.showing')} {filteredUsers.length} / {users.length} {t('superAdmin.users.users')}
        </div>
      </div>

      {resetPasswordModal.show && resetPasswordModal.user && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              {t('superAdmin.users.passwordReset')}
            </h2>

            <div className="mb-6">
              <p className="text-sm text-gray-600 mb-4">
                {t('superAdmin.users.passwordResetFor')} <strong>{resetPasswordModal.user.first_name} {resetPasswordModal.user.last_name}</strong>
              </p>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <p className="text-sm text-gray-700 mb-2">{t('superAdmin.users.newPassword')}:</p>
                <div className="font-mono text-lg font-bold text-orange-900 bg-white px-4 py-2 rounded border border-orange-300">
                  {resetPasswordModal.password}
                </div>
              </div>

              <p className="text-xs text-gray-500 mt-3">
                {t('superAdmin.users.passwordNote')}
              </p>
            </div>

            <button
              onClick={() => setResetPasswordModal({show: false, user: null, password: ''})}
              className="w-full px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
