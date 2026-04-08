import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, School, Plus, CreditCard as Edit, Power, UserCog, MapPin, Mail, Phone, Search, UserPlus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ALGERIAN_WILAYAS } from '../lib/algerianWilayas';
import type { School as SchoolType } from '../types';

export default function SuperAdminSchools() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, setSchool } = useAuth();
  const [schools, setSchools] = useState<SchoolType[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingSchool, setEditingSchool] = useState<SchoolType | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    name_ar: '',
    city: '',
    wilaya: '',
    address: '',
    phone: '',
    email: '',
    admin_first_name: '',
    admin_last_name: '',
    admin_first_name_ar: '',
    admin_last_name_ar: '',
    admin_email: '',
    admin_phone: ''
  });
  const [showCreateAdminModal, setShowCreateAdminModal] = useState(false);
  const [selectedSchoolForAdmin, setSelectedSchoolForAdmin] = useState<SchoolType | null>(null);
  const [adminFormData, setAdminFormData] = useState({
    first_name: '',
    last_name: '',
    first_name_ar: '',
    last_name_ar: '',
    email: '',
    phone: ''
  });
  const [createdAdmin, setCreatedAdmin] = useState<any>(null);

  useEffect(() => {
    if (!user || user.role !== 'super_admin') {
      navigate('/schools');
      return;
    }

    loadSchools();
  }, [user, navigate]);

  const loadSchools = async () => {
    try {
      if (!user?.id) return;

      const { data, error } = await supabase.rpc('super_admin_list_schools', {
        p_user_id: user.id
      });

      if (error) throw error;
      setSchools(data || []);
    } catch (error) {
      console.error('Error loading schools:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (!user?.id) return;

      if (editingSchool) {
        const { error } = await supabase.rpc('super_admin_update_school', {
          p_user_id: user.id,
          p_school_id: editingSchool.id,
          p_name: formData.name,
          p_city: formData.city,
          p_wilaya: formData.wilaya,
          p_name_ar: formData.name_ar || null,
          p_address: formData.address || null,
          p_phone: formData.phone || null,
          p_email: formData.email || null
        });

        if (error) throw error;
      } else {
        const { data: schoolData, error: schoolError } = await supabase.rpc('super_admin_create_school', {
          p_user_id: user.id,
          p_name: formData.name,
          p_city: formData.city,
          p_wilaya: formData.wilaya,
          p_name_ar: formData.name_ar || null,
          p_address: formData.address || null,
          p_phone: formData.phone || null,
          p_email: formData.email || null
        });

        if (schoolError) throw schoolError;

        const newSchoolId = schoolData;

        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-admin-account`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
            body: JSON.stringify({
              first_name: formData.admin_first_name,
              last_name: formData.admin_last_name,
              first_name_ar: formData.admin_first_name_ar,
              last_name_ar: formData.admin_last_name_ar,
              email: formData.admin_email,
              phone: formData.admin_phone,
              school_id: newSchoolId,
              creator_user_id: user.id
            }),
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to create admin account');
        }

        const result = await response.json();
        alert(`École créée avec succès!\n\nIdentifiants de l'administrateur:\nNom d'utilisateur: ${result.admin.username}\nMot de passe: ${result.admin.password}\n\nUn email a été envoyé à l'adresse fournie.`);
      }

      setShowModal(false);
      setEditingSchool(null);
      setFormData({
        name: '',
        name_ar: '',
        city: '',
        wilaya: '',
        address: '',
        phone: '',
        email: '',
        admin_first_name: '',
        admin_last_name: '',
        admin_first_name_ar: '',
        admin_last_name_ar: '',
        admin_email: '',
        admin_phone: ''
      });
      loadSchools();
    } catch (error) {
      console.error('Error saving school:', error);
      alert(error instanceof Error ? error.message : 'Erreur lors de la création');
    }
  };

  const handleEdit = (school: SchoolType) => {
    setEditingSchool(school);
    setFormData({
      name: school.name,
      name_ar: school.name_ar || '',
      city: school.city,
      wilaya: school.wilaya,
      address: school.address || '',
      phone: school.phone || '',
      email: school.email || ''
    });
    setShowModal(true);
  };

  const handleToggleStatus = async (school: SchoolType) => {
    try {
      if (!user?.id) return;

      const newStatus = !(school as any).is_active;

      const { error } = await supabase.rpc('super_admin_toggle_school_status', {
        p_user_id: user.id,
        p_school_id: school.id,
        p_new_status: newStatus
      });

      if (error) throw error;
      loadSchools();
    } catch (error) {
      console.error('Error toggling school status:', error);
    }
  };

  const handleDeleteSchool = async (school: SchoolType) => {
    if (!user?.id) return;

    const confirmed = confirm(
      `ATTENTION: Vous allez supprimer définitivement l'école "${school.name}" et toutes les données associées (utilisateurs, classes, notes, etc.).\n\nCette action est IRRÉVERSIBLE.\n\nÊtes-vous sûr de vouloir continuer ?`
    );
    if (!confirmed) return;

    const doubleConfirm = confirm(
      `Dernière confirmation: Tapez OK pour supprimer "${school.name}" et TOUTES ses données.`
    );
    if (!doubleConfirm) return;

    try {
      const { error } = await supabase.rpc('super_admin_delete_school', {
        p_user_id: user.id,
        p_school_id: school.id
      });

      if (error) throw error;

      alert('École supprimée avec succès.');
      loadSchools();
    } catch (error) {
      console.error('Error deleting school:', error);
      alert(error instanceof Error ? error.message : 'Erreur lors de la suppression');
    }
  };

  const handleImpersonate = (school: SchoolType) => {
    // Store original super admin user
    if (user) {
      localStorage.setItem('original_super_admin', JSON.stringify(user));
    }

    // Set impersonation mode
    localStorage.setItem('impersonation_mode', 'true');
    localStorage.setItem('impersonation_school', JSON.stringify(school));
    localStorage.setItem('edunote_selected_school', JSON.stringify(school));
    setSchool(school);

    // Navigate to dashboard
    navigate('/dashboard');
  };

  const handleCreateAdmin = (school: SchoolType) => {
    setSelectedSchoolForAdmin(school);
    setAdminFormData({
      first_name: '',
      last_name: '',
      first_name_ar: '',
      last_name_ar: '',
      email: '',
      phone: ''
    });
    setCreatedAdmin(null);
    setShowCreateAdminModal(true);
  };

  const handleSubmitAdmin = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-admin-account`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            first_name: adminFormData.first_name,
            last_name: adminFormData.last_name,
            first_name_ar: adminFormData.first_name_ar,
            last_name_ar: adminFormData.last_name_ar,
            email: adminFormData.email,
            phone: adminFormData.phone,
            school_id: selectedSchoolForAdmin?.id,
            creator_user_id: user?.id
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create admin account');
      }

      const result = await response.json();
      setCreatedAdmin(result.admin);
    } catch (error) {
      console.error('Error creating admin:', error);
      alert(error instanceof Error ? error.message : 'Error creating admin account');
    }
  };

  const filteredSchools = schools.filter(school =>
    school.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    school.name_ar?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    school.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
    school.wilaya.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/super-admin')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{t('superAdmin.schools.title')}</h1>
                <p className="text-sm text-gray-600">{t('superAdmin.schools.subtitle')}</p>
              </div>
            </div>

            <button
              onClick={() => {
                setEditingSchool(null);
                setFormData({
                  name: '',
                  name_ar: '',
                  city: '',
                  wilaya: '',
                  address: '',
                  phone: '',
                  email: '',
                  admin_first_name: '',
                  admin_last_name: '',
                  admin_first_name_ar: '',
                  admin_last_name_ar: '',
                  admin_email: '',
                  admin_phone: ''
                });
                setShowModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t('superAdmin.schools.addSchool')}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('superAdmin.schools.search')}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSchools.map((school) => (
            <div
              key={school.id}
              className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                  <School className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex gap-2">
                  {!(school as any).is_active && (
                    <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded">
                      {t('common.inactive')}
                    </span>
                  )}
                  <button
                    onClick={() => handleEdit(school)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    title={t('common.edit')}
                  >
                    <Edit className="w-4 h-4 text-gray-600" />
                  </button>
                  <button
                    onClick={() => handleToggleStatus(school)}
                    className={`p-2 hover:bg-gray-100 rounded-lg transition-colors ${
                      !(school as any).is_active ? 'text-green-600' : 'text-red-600'
                    }`}
                    title={(school as any).is_active ? t('superAdmin.schools.suspend') : t('superAdmin.schools.activate')}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteSchool(school)}
                    className="p-2 hover:bg-red-50 rounded-lg transition-colors text-red-500"
                    title="Supprimer l'école"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-bold text-gray-900 mb-1">{school.name}</h3>
              {school.name_ar && (
                <p className="text-sm text-gray-600 mb-4 font-arabic">{school.name_ar}</p>
              )}

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin className="w-4 h-4" />
                  <span>{school.city}, {school.wilaya}</span>
                </div>
                {school.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="w-4 h-4" />
                    <span>{school.phone}</span>
                  </div>
                )}
                {school.email && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Mail className="w-4 h-4" />
                    <span>{school.email}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <button
                  onClick={() => handleCreateAdmin(school)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg transition-colors font-medium"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t('superAdmin.schools.createAdmin')}</span>
                </button>
                <button
                  onClick={() => handleImpersonate(school)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-lg transition-colors font-medium"
                >
                  <UserCog className="w-4 h-4" />
                  <span>{t('superAdmin.schools.manageSchool')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredSchools.length === 0 && (
          <div className="text-center py-12">
            <School className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">{t('superAdmin.schools.noSchools')}</p>
          </div>
        )}
      </div>

      {showCreateAdminModal && selectedSchoolForAdmin && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">
                {t('superAdmin.schools.createAdminTitle')}
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                {t('superAdmin.schools.forSchool')}: <strong>{selectedSchoolForAdmin.name}</strong>
              </p>
            </div>

            {!createdAdmin ? (
              <form onSubmit={handleSubmitAdmin} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('superAdmin.schools.form.firstNameFr')} *
                    </label>
                    <input
                      type="text"
                      value={adminFormData.first_name}
                      onChange={(e) => setAdminFormData({ ...adminFormData, first_name: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('superAdmin.schools.form.lastNameFr')} *
                    </label>
                    <input
                      type="text"
                      value={adminFormData.last_name}
                      onChange={(e) => setAdminFormData({ ...adminFormData, last_name: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('superAdmin.schools.form.firstNameAr')}
                    </label>
                    <input
                      type="text"
                      value={adminFormData.first_name_ar}
                      onChange={(e) => setAdminFormData({ ...adminFormData, first_name_ar: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      dir="rtl"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('superAdmin.schools.form.lastNameAr')}
                    </label>
                    <input
                      type="text"
                      value={adminFormData.last_name_ar}
                      onChange={(e) => setAdminFormData({ ...adminFormData, last_name_ar: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      dir="rtl"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('superAdmin.schools.form.email')}
                    </label>
                    <input
                      type="email"
                      value={adminFormData.email}
                      onChange={(e) => setAdminFormData({ ...adminFormData, email: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t('superAdmin.schools.form.phone')}
                    </label>
                    <input
                      type="tel"
                      value={adminFormData.phone}
                      onChange={(e) => setAdminFormData({ ...adminFormData, phone: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateAdminModal(false);
                      setSelectedSchoolForAdmin(null);
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                  >
                    {t('superAdmin.schools.createAdminButton')}
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-6">
                <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <UserPlus className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-green-900">{t('superAdmin.schools.adminCreated')}</h3>
                      <p className="text-sm text-green-700">{createdAdmin.first_name} {createdAdmin.last_name}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-medium text-green-700 uppercase tracking-wide">
                        {t('superAdmin.schools.credentials.username')}
                      </label>
                      <div className="mt-1 px-4 py-3 bg-white border border-green-300 rounded-lg font-mono text-lg font-bold text-green-900">
                        {createdAdmin.username}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-green-700 uppercase tracking-wide">
                        {t('superAdmin.schools.credentials.password')}
                      </label>
                      <div className="mt-1 px-4 py-3 bg-white border border-green-300 rounded-lg font-mono text-lg font-bold text-green-900">
                        {createdAdmin.password}
                      </div>
                    </div>

                    {createdAdmin.email && (
                      <div>
                        <label className="text-xs font-medium text-green-700 uppercase tracking-wide">
                          {t('superAdmin.schools.credentials.email')}
                        </label>
                        <div className="mt-1 px-4 py-3 bg-white border border-green-300 rounded-lg text-sm text-green-900">
                          {createdAdmin.email}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-xs text-amber-800">
                      {t('superAdmin.schools.credentials.warning')}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setShowCreateAdminModal(false);
                    setSelectedSchoolForAdmin(null);
                    setCreatedAdmin(null);
                  }}
                  className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                >
                  {t('common.close')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">
                {editingSchool ? t('superAdmin.schools.editSchool') : t('superAdmin.schools.addSchool')}
              </h2>
            </div>

            <form onSubmit={handleCreateOrUpdate} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('superAdmin.schools.form.nameFr')}
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('superAdmin.schools.form.nameAr')}
                  </label>
                  <input
                    type="text"
                    value={formData.name_ar}
                    onChange={(e) => setFormData({ ...formData, name_ar: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    dir="rtl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('superAdmin.schools.form.city')}
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('superAdmin.schools.form.wilaya')}
                  </label>
                  <select
                    value={formData.wilaya}
                    onChange={(e) => setFormData({ ...formData, wilaya: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  >
                    <option value="">Sélectionnez une wilaya</option>
                    {ALGERIAN_WILAYAS.map((wilaya) => (
                      <option key={wilaya.code} value={wilaya.name}>
                        {wilaya.code} - {wilaya.name} / {wilaya.nameAr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('superAdmin.schools.form.address')}
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('superAdmin.schools.form.phone')}
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('superAdmin.schools.form.email')}
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>
              </div>

              {!editingSchool && (
                <>
                  <div className="border-t pt-4 mt-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Informations de l'administrateur
                    </h3>
                    <p className="text-sm text-gray-600 mb-4">
                      L'administrateur recevra automatiquement ses identifiants par email
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('superAdmin.schools.form.firstNameFr')} *
                        </label>
                        <input
                          type="text"
                          value={formData.admin_first_name}
                          onChange={(e) => setFormData({ ...formData, admin_first_name: e.target.value })}
                          required
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('superAdmin.schools.form.lastNameFr')} *
                        </label>
                        <input
                          type="text"
                          value={formData.admin_last_name}
                          onChange={(e) => setFormData({ ...formData, admin_last_name: e.target.value })}
                          required
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('superAdmin.schools.form.firstNameAr')}
                        </label>
                        <input
                          type="text"
                          value={formData.admin_first_name_ar}
                          onChange={(e) => setFormData({ ...formData, admin_first_name_ar: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                          dir="rtl"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('superAdmin.schools.form.lastNameAr')}
                        </label>
                        <input
                          type="text"
                          value={formData.admin_last_name_ar}
                          onChange={(e) => setFormData({ ...formData, admin_last_name_ar: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                          dir="rtl"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('superAdmin.schools.form.email')} *
                        </label>
                        <input
                          type="email"
                          value={formData.admin_email}
                          onChange={(e) => setFormData({ ...formData, admin_email: e.target.value })}
                          required
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('superAdmin.schools.form.phone')}
                        </label>
                        <input
                          type="tel"
                          value={formData.admin_phone}
                          onChange={(e) => setFormData({ ...formData, admin_phone: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingSchool(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors"
                >
                  {editingSchool ? t('common.save') : t('common.create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
