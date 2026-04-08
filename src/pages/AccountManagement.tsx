import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Users, Download, Pencil, Save, X, Plus, Trash2, Search, KeyRound } from 'lucide-react';
import { downloadCredentialsPDF } from '../lib/credentialsPdfGenerator';

interface UserAccount {
  id: string;
  first_name: string;
  last_name: string;
  first_name_ar: string;
  last_name_ar: string;
  email: string;
  phone: string;
  username: string;
  role: string;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
}

export default function AccountManagement() {
  const { t } = useTranslation();
  const { user, school } = useAuth();
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<UserAccount>>({});
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [showCreateAdminModal, setShowCreateAdminModal] = useState(false);
  const [adminForm, setAdminForm] = useState({ first_name: '', last_name: '', email: '', phone: '' });
  const [creating, setCreating] = useState(false);
  const [adminCredentials, setAdminCredentials] = useState<{
    username: string; password: string; activation_code: string;
    first_name: string; last_name: string; email: string; phone: string;
  } | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetCredentials, setResetCredentials] = useState<{ username: string; password: string; name: string } | null>(null);

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const { data: users } = await supabase
        .from('users')
        .select('*')
        .eq('school_id', school?.id)
        .order('role', { ascending: true })
        .order('last_name', { ascending: true });

      setAccounts((users || []).map(u => ({
        id: u.id,
        first_name: u.first_name || '',
        last_name: u.last_name || '',
        first_name_ar: u.first_name_ar || '',
        last_name_ar: u.last_name_ar || '',
        email: u.email || '',
        phone: u.phone || '',
        username: u.username || '',
        role: u.role,
        is_active: u.is_active ?? true,
        must_change_password: u.must_change_password ?? false,
        created_at: u.created_at,
      })));
    } catch (error) {
      console.error('Error loading accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (account: UserAccount) => {
    setEditingId(account.id);
    setEditForm({
      first_name: account.first_name,
      last_name: account.last_name,
      first_name_ar: account.first_name_ar,
      last_name_ar: account.last_name_ar,
      email: account.email,
      phone: account.phone,
    });
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({
          first_name: editForm.first_name,
          last_name: editForm.last_name,
          first_name_ar: editForm.first_name_ar || null,
          last_name_ar: editForm.last_name_ar || null,
          email: editForm.email || null,
          phone: editForm.phone || null,
        })
        .eq('id', editingId);

      if (error) throw error;
      setEditingId(null);
      setEditForm({});
      loadAccounts();
    } catch (error) {
      console.error('Error updating account:', error);
      alert(t('accounts.updateError'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (account: UserAccount) => {
    if (account.id === user?.id) {
      alert('Vous ne pouvez pas supprimer votre propre compte.');
      return;
    }

    const confirmMsg = `${t('common.delete')} ${account.first_name} ${account.last_name} (${getRoleLabel(account.role)}) ?\n\nCette action est irréversible.`;
    if (!confirm(confirmMsg)) return;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const adminId = sessionData.session?.user?.id || user?.id;

      const { error } = await supabase.rpc('admin_delete_user', {
        p_admin_id: adminId,
        p_user_id: account.id,
      });

      if (error) throw error;
      loadAccounts();
    } catch (error: any) {
      console.error('Error deleting account:', error);
      alert(`Erreur: ${error.message}`);
    }
  };

  const handleResetPassword = async (account: UserAccount) => {
    if (!confirm(`${t('accounts.confirmResetPassword')}\n\n${account.first_name} ${account.last_name}`)) return;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const adminId = sessionData.session?.user?.id || user?.id;

      const { data: result, error } = await supabase.rpc('admin_reset_user_password', {
        p_admin_id: adminId,
        p_user_id: account.id,
      });

      if (error) throw error;
      const credentials = result as any;

      setResetCredentials({
        username: credentials.username,
        password: credentials.temporary_password,
        name: credentials.user_name,
      });
      setShowResetModal(true);
      loadAccounts();
    } catch (error: any) {
      console.error('Error resetting password:', error);
      alert(t('accounts.resetPasswordError') + ': ' + error.message);
    }
  };

  const handleCreateAdminAccount = async () => {
    if (!adminForm.first_name || !adminForm.last_name) {
      alert(t('accounts.firstAndLastNameRequired'));
      return;
    }
    if (!school?.id) return;

    setCreating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-admin-account`,
        {
          method: 'POST',
          headers: {
            'Authorization': session?.access_token
              ? `Bearer ${session.access_token}`
              : `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            first_name: adminForm.first_name,
            last_name: adminForm.last_name,
            email: adminForm.email || null,
            phone: adminForm.phone || null,
            school_id: school.id,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create admin account');
      }

      const data = await response.json();
      if (!data?.admin) throw new Error('Format de réponse invalide');

      setAdminCredentials(data.admin);
      setShowCreateAdminModal(false);
      setAdminForm({ first_name: '', last_name: '', email: '', phone: '' });
      loadAccounts();
    } catch (error: any) {
      console.error('Error creating admin account:', error);
      alert(t('accounts.createError') + ': ' + error.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDownloadAdminCredentials = () => {
    if (!adminCredentials) return;
    downloadCredentialsPDF(
      [{
        student: {
          username: adminCredentials.username,
          password: adminCredentials.password,
          activation_code: adminCredentials.activation_code,
          role: 'admin',
          first_name: adminCredentials.first_name,
          last_name: adminCredentials.last_name,
        },
        parents: [],
        class_name: '',
      }],
      school?.name || 'École',
      `identifiants_admin_${adminCredentials.first_name}_${adminCredentials.last_name}.pdf`
    );
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'student': return t('roles.student');
      case 'parent': return t('roles.parent');
      case 'teacher': return t('roles.teacher');
      case 'admin': return t('roles.admin');
      default: return role;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'student': return 'bg-sky-100 text-sky-800';
      case 'parent': return 'bg-emerald-100 text-emerald-800';
      case 'teacher': return 'bg-amber-100 text-amber-800';
      case 'admin': return 'bg-rose-100 text-rose-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredAccounts = accounts
    .filter(a => roleFilter === 'all' || a.role === roleFilter)
    .filter(a => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.first_name.toLowerCase().includes(q) ||
        a.last_name.toLowerCase().includes(q) ||
        a.username.toLowerCase().includes(q) ||
        (a.email && a.email.toLowerCase().includes(q))
      );
    });

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12 text-gray-500">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-slate-700 to-slate-900 rounded-2xl shadow-lg p-8 text-white">
        <h1 className="text-3xl font-bold mb-1">{t('accounts.title')}</h1>
        <p className="text-slate-300">{t('accounts.description')}</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-3 flex-1 w-full sm:w-auto">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('common.search') + '...'}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="all">{t('accounts.allRoles')}</option>
              <option value="admin">{t('roles.admin')}</option>
              <option value="teacher">{t('roles.teacher')}</option>
              <option value="parent">{t('roles.parent')}</option>
              <option value="student">{t('roles.student')}</option>
            </select>
          </div>
          <button
            onClick={() => setShowCreateAdminModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {t('accounts.createAdminAccount')}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">{t('accounts.accountsList')}</h2>
          <span className="text-sm text-slate-500">{filteredAccounts.length} {t('accounts.accountsCount')}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('accounts.name')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('auth.username')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('users.email')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('users.phone')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('users.role')}</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    {t('accounts.noAccountsFound')}
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((account) => (
                  <React.Fragment key={account.id}>
                    <tr className={`hover:bg-slate-50 transition-colors ${!account.is_active ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3 text-sm">
                        <div className="font-medium text-slate-900">
                          {account.first_name} {account.last_name}
                        </div>
                        {account.first_name_ar && (
                          <div className="text-xs text-slate-500" dir="rtl">
                            {account.first_name_ar} {account.last_name_ar}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-slate-600">{account.username}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{account.email || '-'}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{account.phone || '-'}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getRoleColor(account.role)}`}>
                          {getRoleLabel(account.role)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleEdit(account)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title={t('common.edit')}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleResetPassword(account)}
                            className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                            title={t('accounts.resetPassword')}
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                          {account.id !== user?.id && (
                            <button
                              onClick={() => handleDelete(account)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title={t('common.delete')}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {editingId === account.id && (
                      <tr className="bg-blue-50/50">
                        <td colSpan={6} className="px-4 py-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 max-w-4xl">
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">{t('users.firstName')}</label>
                              <input
                                type="text"
                                value={editForm.first_name || ''}
                                onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">{t('users.lastName')}</label>
                              <input
                                type="text"
                                value={editForm.last_name || ''}
                                onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">{t('users.email')}</label>
                              <input
                                type="email"
                                value={editForm.email || ''}
                                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">{t('users.firstName')} (AR)</label>
                              <input
                                type="text"
                                dir="rtl"
                                value={editForm.first_name_ar || ''}
                                onChange={(e) => setEditForm({ ...editForm, first_name_ar: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">{t('users.lastName')} (AR)</label>
                              <input
                                type="text"
                                dir="rtl"
                                value={editForm.last_name_ar || ''}
                                onChange={(e) => setEditForm({ ...editForm, last_name_ar: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1">{t('users.phone')}</label>
                              <input
                                type="tel"
                                value={editForm.phone || ''}
                                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2 mt-3">
                            <button
                              onClick={handleSaveEdit}
                              disabled={saving}
                              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50"
                            >
                              <Save className="w-4 h-4" />
                              {saving ? t('common.loading') : t('common.save')}
                            </button>
                            <button
                              onClick={() => { setEditingId(null); setEditForm({}); }}
                              className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 text-sm"
                            >
                              <X className="w-4 h-4" />
                              {t('common.cancel')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateAdminModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">{t('accounts.createAdminAccount')}</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t('users.firstName')} *</label>
                  <input
                    type="text"
                    value={adminForm.first_name}
                    onChange={(e) => setAdminForm({ ...adminForm, first_name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t('users.lastName')} *</label>
                  <input
                    type="text"
                    value={adminForm.last_name}
                    onChange={(e) => setAdminForm({ ...adminForm, last_name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('users.email')}</label>
                <input
                  type="email"
                  value={adminForm.email}
                  onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('users.phone')}</label>
                <input
                  type="tel"
                  value={adminForm.phone}
                  onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setShowCreateAdminModal(false); setAdminForm({ first_name: '', last_name: '', email: '', phone: '' }); }}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleCreateAdminAccount}
                disabled={creating}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {creating ? t('common.loading') : t('common.create')}
              </button>
            </div>
          </div>
        </div>
      )}

      {adminCredentials && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">{t('accounts.adminAccountCreated')}</h2>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 mb-4">
              <div>
                <p className="text-xs text-slate-500">{t('accounts.name')}</p>
                <p className="font-medium">{adminCredentials.first_name} {adminCredentials.last_name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t('auth.username')}</p>
                <p className="font-mono font-bold text-lg">{adminCredentials.username}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t('recovery.temporaryPassword')}</p>
                <p className="font-mono font-bold text-lg">{adminCredentials.password}</p>
              </div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-amber-800">{t('recovery.mustChangePassword')}</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleDownloadAdminCredentials}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
              >
                <Download className="w-4 h-4" />
                {t('accounts.downloadWelcomeSheet')}
              </button>
              <button
                onClick={() => setAdminCredentials(null)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showResetModal && resetCredentials && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">{t('accounts.passwordResetSuccess')}</h2>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 mb-4">
              <p className="text-sm text-slate-600">{t('accounts.newCredentialsFor')} <strong>{resetCredentials.name}</strong></p>
              <div>
                <p className="text-xs text-slate-500">{t('auth.username')}</p>
                <p className="font-mono font-bold text-lg">{resetCredentials.username}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t('recovery.temporaryPassword')}</p>
                <p className="font-mono font-bold text-lg">{resetCredentials.password}</p>
              </div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-amber-800">{t('recovery.mustChangePassword')}</p>
            </div>
            <button
              onClick={() => { setShowResetModal(false); setResetCredentials(null); }}
              className="w-full bg-blue-600 text-white rounded-lg px-4 py-2 hover:bg-blue-700"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
