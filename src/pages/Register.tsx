import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { School, ArrowLeft, Globe, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function Register() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isRTL = i18n.language === 'ar';

  const [step, setStep] = useState<'school' | 'admin' | 'success'>('school');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [schoolData, setSchoolData] = useState({
    name: '',
    name_ar: '',
    city: '',
    wilaya: '',
    address: '',
    phone: '',
    email: '',
  });

  const [adminData, setAdminData] = useState({
    firstName: '',
    lastName: '',
    firstName_ar: '',
    lastName_ar: '',
    email: '',
    phone: '',
    username: '',
    password: '',
    confirmPassword: '',
  });

  const toggleLanguage = () => {
    const newLang = i18n.language === 'fr' ? 'ar' : 'fr';
    i18n.changeLanguage(newLang);
  };

  const handleSchoolSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!schoolData.name || !schoolData.city || !schoolData.wilaya) {
      setError(i18n.language === 'fr' ? 'Veuillez remplir tous les champs requis' : 'يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    setStep('admin');
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (adminData.password !== adminData.confirmPassword) {
      setError(i18n.language === 'fr' ? 'Les mots de passe ne correspondent pas' : 'كلمات المرور غير متطابقة');
      setLoading(false);
      return;
    }

    if (adminData.password.length < 6) {
      setError(i18n.language === 'fr' ? 'Le mot de passe doit contenir au moins 6 caractères' : 'يجب أن تحتوي كلمة المرور على 6 أحرف على الأقل');
      setLoading(false);
      return;
    }

    try {
      const { data: schoolResult, error: schoolError } = await supabase
        .from('schools')
        .insert([schoolData])
        .select()
        .single();

      if (schoolError) throw schoolError;

      const { error: userError } = await supabase.from('users').insert([
        {
          school_id: schoolResult.id,
          username: adminData.username,
          password_hash: adminData.password,
          role: 'admin',
          first_name: adminData.firstName,
          last_name: adminData.lastName,
          first_name_ar: adminData.firstName_ar || null,
          last_name_ar: adminData.lastName_ar || null,
          email: adminData.email || null,
          phone: adminData.phone || null,
          is_active: true,
          must_change_password: false,
        },
      ]);

      if (userError) throw userError;

      setStep('success');
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(
        i18n.language === 'fr'
          ? 'Une erreur est survenue lors de l\'inscription'
          : 'حدث خطأ أثناء التسجيل'
      );
    } finally {
      setLoading(false);
    }
  };

  const wilayas = [
    'Adrar', 'Chlef', 'Laghouat', 'Oum El Bouaghi', 'Batna', 'Béjaïa', 'Biskra', 'Béchar',
    'Blida', 'Bouira', 'Tamanrasset', 'Tébessa', 'Tlemcen', 'Tiaret', 'Tizi Ouzou',
    'Alger', 'Djelfa', 'Jijel', 'Sétif', 'Saïda', 'Skikda', 'Sidi Bel Abbès',
    'Annaba', 'Guelma', 'Constantine', 'Médéa', 'Mostaganem', 'M\'Sila', 'Mascara',
    'Ouargla', 'Oran', 'El Bayadh', 'Illizi', 'Bordj Bou Arréridj', 'Boumerdès',
    'El Tarf', 'Tindouf', 'Tissemsilt', 'El Oued', 'Khenchela', 'Souk Ahras',
    'Tipaza', 'Mila', 'Aïn Defla', 'Naâma', 'Aïn Témouchent', 'Ghardaïa', 'Relizane',
  ];

  if (step === 'success') {
    return (
      <div className={`min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4 ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-2xl p-8 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {i18n.language === 'fr' ? 'Inscription réussie !' : 'التسجيل ناجح!'}
            </h2>
            <p className="text-gray-600 mb-8">
              {i18n.language === 'fr'
                ? 'Votre établissement et votre compte administrateur ont été créés avec succès.'
                : 'تم إنشاء مؤسستك وحساب المسؤول بنجاح.'}
            </p>
            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 mb-6 text-left rtl:text-right">
              <h3 className="font-semibold text-gray-900 mb-2">
                {i18n.language === 'fr' ? 'Vos identifiants de connexion :' : 'بيانات الدخول الخاصة بك:'}
              </h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-600">{i18n.language === 'fr' ? 'Identifiant :' : 'اسم المستخدم:'} </span>
                  <span className="font-mono font-semibold">{adminData.username}</span>
                </div>
                <div>
                  <span className="text-gray-600">{i18n.language === 'fr' ? 'Établissement :' : 'المؤسسة:'} </span>
                  <span className="font-semibold">{schoolData.name}</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => navigate('/login')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-colors"
            >
              {i18n.language === 'fr' ? 'Se connecter' : 'تسجيل الدخول'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-blue-50 to-gray-50 ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="absolute top-4 left-4 rtl:left-auto rtl:right-4">
        <button
          onClick={() => (step === 'admin' ? setStep('school') : navigate('/'))}
          className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-white hover:bg-gray-50 rounded-lg shadow-sm transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{t('common.back')}</span>
        </button>
      </div>

      <div className="absolute top-4 right-4 rtl:right-auto rtl:left-4">
        <button
          onClick={toggleLanguage}
          className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-white hover:bg-gray-50 rounded-lg shadow-sm transition-colors"
        >
          <Globe className="w-5 h-5" />
          <span>{i18n.language === 'fr' ? 'العربية' : 'Français'}</span>
        </button>
      </div>

      <div className="container mx-auto px-4 py-16 max-w-2xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <School className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {i18n.language === 'fr' ? 'Créer votre établissement' : 'إنشاء مؤسستك'}
          </h1>
          <p className="text-gray-600">
            {i18n.language === 'fr'
              ? 'Rejoignez EduNote DZ et modernisez votre gestion scolaire'
              : 'انضم إلى EduNote DZ وحدّث إدارتك المدرسية'}
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center space-x-4 rtl:space-x-reverse">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${step === 'school' ? 'bg-blue-600 text-white' : 'bg-green-500 text-white'}`}>
              1
            </div>
            <div className="w-20 h-1 bg-gray-300">
              <div className={`h-full bg-blue-600 transition-all ${step === 'admin' ? 'w-full' : 'w-0'}`}></div>
            </div>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${step === 'admin' ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'}`}>
              2
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">
              {error}
            </div>
          )}

          {step === 'school' && (
            <form onSubmit={handleSchoolSubmit} className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  {i18n.language === 'fr' ? 'Informations de l\'établissement' : 'معلومات المؤسسة'}
                </h2>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Nom de l\'établissement' : 'اسم المؤسسة'} *
                  </label>
                  <input
                    type="text"
                    value={schoolData.name}
                    onChange={(e) => setSchoolData({ ...schoolData, name: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder={i18n.language === 'fr' ? 'Ex: Lycée Mohamed Boudiaf' : 'مثال: ثانوية محمد بوضياف'}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Nom en arabe' : 'الاسم بالعربية'}
                  </label>
                  <input
                    type="text"
                    value={schoolData.name_ar}
                    onChange={(e) => setSchoolData({ ...schoolData, name_ar: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="ثانوية محمد بوضياف"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Wilaya' : 'الولاية'} *
                  </label>
                  <select
                    value={schoolData.wilaya}
                    onChange={(e) => setSchoolData({ ...schoolData, wilaya: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">
                      {i18n.language === 'fr' ? 'Sélectionner une wilaya' : 'اختر ولاية'}
                    </option>
                    {wilayas.map((wilaya) => (
                      <option key={wilaya} value={wilaya}>
                        {wilaya}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Commune' : 'البلدية'} *
                  </label>
                  <input
                    type="text"
                    value={schoolData.city}
                    onChange={(e) => setSchoolData({ ...schoolData, city: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {i18n.language === 'fr' ? 'Adresse' : 'العنوان'}
                </label>
                <input
                  type="text"
                  value={schoolData.address}
                  onChange={(e) => setSchoolData({ ...schoolData, address: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Téléphone' : 'الهاتف'}
                  </label>
                  <input
                    type="tel"
                    value={schoolData.phone}
                    onChange={(e) => setSchoolData({ ...schoolData, phone: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="+213 XXX XXX XXX"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={schoolData.email}
                    onChange={(e) => setSchoolData({ ...schoolData, email: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="contact@ecole.dz"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-colors"
              >
                {i18n.language === 'fr' ? 'Continuer' : 'متابعة'}
              </button>
            </form>
          )}

          {step === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  {i18n.language === 'fr' ? 'Compte administrateur' : 'حساب المسؤول'}
                </h2>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Prénom' : 'الاسم'} *
                  </label>
                  <input
                    type="text"
                    value={adminData.firstName}
                    onChange={(e) => setAdminData({ ...adminData, firstName: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Nom' : 'اللقب'} *
                  </label>
                  <input
                    type="text"
                    value={adminData.lastName}
                    onChange={(e) => setAdminData({ ...adminData, lastName: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Prénom en arabe' : 'الاسم بالعربية'}
                  </label>
                  <input
                    type="text"
                    value={adminData.firstName_ar}
                    onChange={(e) => setAdminData({ ...adminData, firstName_ar: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Nom en arabe' : 'اللقب بالعربية'}
                  </label>
                  <input
                    type="text"
                    value={adminData.lastName_ar}
                    onChange={(e) => setAdminData({ ...adminData, lastName_ar: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {i18n.language === 'fr' ? 'Identifiant de connexion' : 'اسم المستخدم'} *
                </label>
                <input
                  type="text"
                  value={adminData.username}
                  onChange={(e) => setAdminData({ ...adminData, username: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={i18n.language === 'fr' ? 'Ex: admin_mohamed' : 'مثال: admin_mohamed'}
                  required
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={adminData.email}
                    onChange={(e) => setAdminData({ ...adminData, email: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Téléphone' : 'الهاتف'}
                  </label>
                  <input
                    type="tel"
                    value={adminData.phone}
                    onChange={(e) => setAdminData({ ...adminData, phone: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Mot de passe' : 'كلمة المرور'} *
                  </label>
                  <input
                    type="password"
                    value={adminData.password}
                    onChange={(e) => setAdminData({ ...adminData, password: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    minLength={6}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {i18n.language === 'fr' ? 'Confirmer le mot de passe' : 'تأكيد كلمة المرور'} *
                  </label>
                  <input
                    type="password"
                    value={adminData.confirmPassword}
                    onChange={(e) => setAdminData({ ...adminData, confirmPassword: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    minLength={6}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading
                  ? i18n.language === 'fr'
                    ? 'Création en cours...'
                    : 'جاري الإنشاء...'
                  : i18n.language === 'fr'
                  ? 'Créer mon établissement'
                  : 'إنشاء مؤسستي'}
              </button>
            </form>
          )}
        </div>

        <div className="text-center mt-6">
          <p className="text-gray-600">
            {i18n.language === 'fr' ? 'Vous avez déjà un compte ?' : 'هل لديك حساب بالفعل؟'}{' '}
            <button onClick={() => navigate('/login')} className="text-blue-600 hover:text-blue-700 font-semibold">
              {i18n.language === 'fr' ? 'Se connecter' : 'تسجيل الدخول'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
