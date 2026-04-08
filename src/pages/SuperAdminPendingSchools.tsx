import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { School, CheckCircle, XCircle, Clock, ArrowLeft, Mail, Phone, MapPin, User } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../hooks/useI18n';

interface PendingSchool {
  id: string;
  name: string;
  name_ar: string;
  city: string;
  wilaya: string;
  address: string;
  phone: string;
  email: string;
  admin_first_name: string;
  admin_last_name: string;
  admin_first_name_ar: string;
  admin_last_name_ar: string;
  admin_email: string;
  admin_phone: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string;
  created_at: string;
}

export default function SuperAdminPendingSchools() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useI18n();
  const [pendingSchools, setPendingSchools] = useState<PendingSchool[]>([]);
  const [approvedSchools, setApprovedSchools] = useState<PendingSchool[]>([]);
  const [rejectedSchools, setRejectedSchools] = useState<PendingSchool[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [selectedSchool, setSelectedSchool] = useState<PendingSchool | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchSchools();
  }, []);

  const fetchSchools = async () => {
    try {
      const { data, error } = await supabase
        .from('pending_schools')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const pending = data?.filter(s => s.status === 'pending') || [];
      const approved = data?.filter(s => s.status === 'approved') || [];
      const rejected = data?.filter(s => s.status === 'rejected') || [];

      setPendingSchools(pending);
      setApprovedSchools(approved);
      setRejectedSchools(rejected);
    } catch (err) {
      console.error('Error fetching schools:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (school: PendingSchool) => {
    setProcessing(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/approve-pending-school`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token || import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ pending_school_id: school.id, user_id: user?.id }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Approval failed');
      }

      if (result.admin) {
        alert(
          `${t('superAdmin.pendingSchools.approvalSuccess')}\n\nIdentifiants administrateur:\nNom d'utilisateur: ${result.admin.username}\nMot de passe: ${result.admin.password}`
        );
      } else {
        alert(t('superAdmin.pendingSchools.approvalSuccess'));
      }

      fetchSchools();
      setSelectedSchool(null);
    } catch (err: any) {
      console.error('Error approving school:', err);
      alert(err.message || t('superAdmin.pendingSchools.approvalError'));
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (school: PendingSchool) => {
    if (!rejectionReason.trim()) {
      alert(t('superAdmin.pendingSchools.rejectionReasonRequired'));
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase
        .from('pending_schools')
        .update({
          status: 'rejected',
          rejection_reason: rejectionReason,
          updated_at: new Date().toISOString()
        })
        .eq('id', school.id);

      if (error) throw error;

      alert(t('superAdmin.pendingSchools.rejectionSuccess'));
      fetchSchools();
      setSelectedSchool(null);
      setRejectionReason('');
    } catch (err: any) {
      console.error('Error rejecting school:', err);
      alert(err.message || t('superAdmin.pendingSchools.rejectionError'));
    } finally {
      setProcessing(false);
    }
  };

  const SchoolCard = ({ school }: { school: PendingSchool }) => (
    <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{school.name}</h3>
          {school.name_ar && <p className="text-sm text-gray-600" dir="rtl">{school.name_ar}</p>}
        </div>
        {school.status === 'pending' && (
          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {t('common.pending')}
          </span>
        )}
        {school.status === 'approved' && (
          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium flex items-center gap-1">
            <CheckCircle className="h-4 w-4" />
            {t('common.approved')}
          </span>
        )}
        {school.status === 'rejected' && (
          <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium flex items-center gap-1">
            <XCircle className="h-4 w-4" />
            {t('common.rejected')}
          </span>
        )}
      </div>

      <div className="space-y-2 text-sm text-gray-600 mb-4">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          <span>{school.city}, {school.wilaya}</span>
        </div>
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4" />
          <span>{school.email}</span>
        </div>
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4" />
          <span>{school.phone}</span>
        </div>
      </div>

      <div className="border-t pt-4 mb-4">
        <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
          <User className="h-4 w-4" />
          {t('superAdmin.pendingSchools.administrator')}
        </h4>
        <div className="space-y-1 text-sm text-gray-600">
          <p>{school.admin_first_name} {school.admin_last_name}</p>
          {school.admin_first_name_ar && (
            <p dir="rtl">{school.admin_first_name_ar} {school.admin_last_name_ar}</p>
          )}
          <p className="flex items-center gap-2">
            <Mail className="h-3 w-3" />
            {school.admin_email}
          </p>
          {school.admin_phone && (
            <p className="flex items-center gap-2">
              <Phone className="h-3 w-3" />
              {school.admin_phone}
            </p>
          )}
        </div>
      </div>

      {school.status === 'rejected' && school.rejection_reason && (
        <div className="border-t pt-4 mb-4">
          <p className="text-sm font-medium text-red-600 mb-1">
            {t('superAdmin.pendingSchools.rejectionReason')}:
          </p>
          <p className="text-sm text-gray-600">{school.rejection_reason}</p>
        </div>
      )}

      {school.status === 'pending' && (
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedSchool(school)}
            className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            {t('common.approve')}
          </button>
          <button
            onClick={() => {
              setSelectedSchool(school);
              setRejectionReason('');
            }}
            className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            {t('common.reject')}
          </button>
        </div>
      )}

      <div className="text-xs text-gray-500 mt-4">
        {t('superAdmin.pendingSchools.submittedOn')}: {new Date(school.created_at).toLocaleDateString()}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">{t('common.loading')}</div>
      </div>
    );
  }

  const currentSchools = activeTab === 'pending' ? pendingSchools : activeTab === 'approved' ? approvedSchools : rejectedSchools;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate('/super-admin')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="h-5 w-5" />
          {t('common.back')}
        </button>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center gap-3 mb-6">
            <School className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {t('superAdmin.pendingSchools.title')}
              </h1>
              <p className="text-gray-600">{t('superAdmin.pendingSchools.subtitle')}</p>
            </div>
          </div>

          <div className="flex gap-2 border-b">
            <button
              onClick={() => setActiveTab('pending')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'pending'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t('superAdmin.pendingSchools.pending')} ({pendingSchools.length})
            </button>
            <button
              onClick={() => setActiveTab('approved')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'approved'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t('superAdmin.pendingSchools.approved')} ({approvedSchools.length})
            </button>
            <button
              onClick={() => setActiveTab('rejected')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'rejected'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t('superAdmin.pendingSchools.rejected')} ({rejectedSchools.length})
            </button>
          </div>
        </div>

        {currentSchools.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <School className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">{t('superAdmin.pendingSchools.noSchools')}</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {currentSchools.map((school) => (
              <SchoolCard key={school.id} school={school} />
            ))}
          </div>
        )}
      </div>

      {selectedSchool && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              {selectedSchool.status === 'pending' && !rejectionReason
                ? t('superAdmin.pendingSchools.confirmApproval')
                : t('superAdmin.pendingSchools.confirmRejection')}
            </h2>

            <p className="text-gray-600 mb-4">
              {selectedSchool.name}
            </p>

            {selectedSchool.status === 'pending' && rejectionReason === '' && (
              <>
                <p className="text-sm text-gray-600 mb-4">
                  {t('superAdmin.pendingSchools.approvalNote')}
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setSelectedSchool(null)}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    onClick={() => handleApprove(selectedSchool)}
                    disabled={processing}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400"
                  >
                    {processing ? t('common.loading') : t('common.approve')}
                  </button>
                </div>
              </>
            )}

            {(rejectionReason !== '' || selectedSchool.status === 'pending') && rejectionReason === '' && (
              <>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('superAdmin.pendingSchools.rejectionReason')} *
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent mb-4"
                  rows={4}
                  placeholder={t('superAdmin.pendingSchools.rejectionPlaceholder')}
                />
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setSelectedSchool(null);
                      setRejectionReason('');
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    onClick={() => handleReject(selectedSchool)}
                    disabled={processing || !rejectionReason.trim()}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400"
                  >
                    {processing ? t('common.loading') : t('common.reject')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
