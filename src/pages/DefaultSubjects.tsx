import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Plus, CreditCard as Edit2, Trash2, Save, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';

interface DefaultSubject {
  id: string;
  name: string;
  name_ar: string;
  subject_code: string;
  coefficients: Record<string, number>;
  is_active: boolean;
}

type LevelCategory = 'primaire' | 'moyen' | 'lycee';

const LEVEL_CATEGORIES: Record<LevelCategory, { label: string; levels: string[] }> = {
  primaire: { label: 'Primaire/أساسي', levels: ['1AP', '2AP', '3AP', '4AP', '5AP'] },
  moyen: { label: 'Moyen (Collège)/متوسطة', levels: ['1AM', '2AM', '3AM', '4AM'] },
  lycee: { label: 'Lycée/ثانوية', levels: ['1AS', '2AS', '3AS'] },
};

const ALL_LEVELS = [
  ...LEVEL_CATEGORIES.primaire.levels,
  ...LEVEL_CATEGORIES.moyen.levels,
  ...LEVEL_CATEGORIES.lycee.levels,
];

export default function DefaultSubjects() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user, school } = useAuth();
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<DefaultSubject[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<DefaultSubject | null>(null);
  const [activeCategory, setActiveCategory] = useState<LevelCategory>('moyen');

  const currentLevels = LEVEL_CATEGORIES[activeCategory].levels;

  const defaultCoefficients = ALL_LEVELS.reduce((acc, level) => {
    acc[level] = 0;
    return acc;
  }, {} as Record<string, number>);

  const [formData, setFormData] = useState({
    name: '',
    name_ar: '',
    subject_code: '',
    coefficients: { ...defaultCoefficients }
  });

  useEffect(() => {
    loadSubjects();
  }, [school]);

  const loadSubjects = async () => {
    if (!school) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('default_subjects')
        .select('*')
        .eq('school_id', school.id)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setSubjects(data || []);
    } catch (error) {
      console.error('Error loading subjects:', error);
      alert(t('defaultSubjects.error_loading') + ': ' + (error as any).message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (subject?: DefaultSubject) => {
    if (subject) {
      setEditingSubject(subject);
      const coefficients = { ...defaultCoefficients };
      if (subject.coefficients) {
        Object.entries(subject.coefficients).forEach(([key, val]) => {
          coefficients[key] = val;
        });
      }
      setFormData({
        name: subject.name,
        name_ar: subject.name_ar,
        subject_code: subject.subject_code,
        coefficients
      });
    } else {
      setEditingSubject(null);
      setFormData({
        name: '',
        name_ar: '',
        subject_code: '',
        coefficients: { ...defaultCoefficients }
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingSubject(null);
    setFormData({
      name: '',
      name_ar: '',
      subject_code: '',
      coefficients: { ...defaultCoefficients }
    });
  };

  const handleSave = async () => {
    if (!school) return;

    try {
      if (editingSubject) {
        const { error } = await supabase
          .from('default_subjects')
          .update({
            name: formData.name,
            name_ar: formData.name_ar,
            subject_code: formData.subject_code,
            coefficients: formData.coefficients,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingSubject.id);

        if (error) throw error;
        alert('Matière mise à jour avec succès');
      } else {
        const { error } = await supabase
          .from('default_subjects')
          .insert({
            school_id: school.id,
            name: formData.name,
            name_ar: formData.name_ar,
            subject_code: formData.subject_code,
            coefficients: formData.coefficients,
            is_active: true
          });

        if (error) throw error;
        alert('Matière ajoutée avec succès');
      }

      handleCloseModal();
      loadSubjects();
    } catch (error: any) {
      console.error('Error saving subject:', error);
      alert('Erreur: ' + error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette matière ?')) return;

    try {
      const { error } = await supabase
        .from('default_subjects')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;

      alert('Matière supprimée avec succès');
      loadSubjects();
    } catch (error) {
      console.error('Error deleting subject:', error);
      alert('Erreur lors de la suppression de la matière');
    }
  };

  const handleInitializeDefaultSubjects = async () => {
    if (!school) return;

    if (!confirm(t('defaultSubjects.confirm_initialize'))) {
      return;
    }

    try {
      const { data, error } = await supabase.rpc('initialize_default_subjects', {
        p_school_id: school.id
      });

      if (error) throw error;

      alert(t('defaultSubjects.success_initialize', { count: data }));
      loadSubjects();
    } catch (error: any) {
      console.error('Error initializing default subjects:', error);
      alert('Erreur lors de l\'initialisation: ' + error.message);
    }
  };

  const handleClearAllSubjects = async () => {
    if (!school) return;

    if (!confirm(t('defaultSubjects.confirm_clear'))) {
      return;
    }

    try {
      const { data, error } = await supabase.rpc('clear_default_subjects', {
        p_school_id: school.id
      });

      if (error) throw error;

      alert(`${data} matière(s) supprimée(s) avec succès!`);
      loadSubjects();
    } catch (error: any) {
      console.error('Error clearing default subjects:', error);
      alert('Erreur lors de la suppression: ' + error.message);
    }
  };

  const hasCoefficientsForCategory = (subject: DefaultSubject, category: LevelCategory) => {
    return LEVEL_CATEGORIES[category].levels.some(level => (subject.coefficients?.[level] || 0) > 0);
  };

  const filteredSubjects = subjects.filter(subject => hasCoefficientsForCategory(subject, activeCategory));

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-xl text-gray-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <BookOpen className="w-10 h-10" />
            <h1 className="text-4xl font-bold">{t('defaultSubjects.title')}</h1>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center space-x-2 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-bold transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>{t('defaultSubjects.create_subject')}</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="border-b border-gray-200">
          <div className="flex">
            {(Object.entries(LEVEL_CATEGORIES) as [LevelCategory, { label: string; levels: string[] }][]).map(([key, { label }]) => (
              <button
                key={key}
                onClick={() => setActiveCategory(key)}
                className={`flex-1 px-6 py-4 text-sm font-bold transition-colors ${
                  activeCategory === key
                    ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {label}
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                  {subjects.filter(s => hasCoefficientsForCategory(s, key)).length}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b-2 border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Matière (FR)
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  المادة (AR)
                </th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Code
                </th>
                {currentLevels.map(level => (
                  <th key={level} className="px-4 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {level}
                  </th>
                ))}
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredSubjects.map(subject => (
                <tr key={subject.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {subject.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900" dir="rtl">
                    {subject.name_ar}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-600 font-mono">
                    {subject.subject_code}
                  </td>
                  {currentLevels.map(level => (
                    <td key={level} className="px-4 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                      {subject.coefficients?.[level] || 0}
                    </td>
                  ))}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                    <div className="flex items-center justify-center space-x-2">
                      <button
                        onClick={() => handleOpenModal(subject)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Modifier"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(subject.id)}
                        className="text-red-600 hover:text-red-800"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredSubjects.length === 0 && (
          <div className="text-center py-12">
            <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-xl text-gray-600">Aucune matière configurée pour {LEVEL_CATEGORIES[activeCategory].label}</p>
            <p className="text-sm text-gray-500 mt-2">{t('defaultSubjects.add_subject_info')}</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="font-bold text-gray-900 mb-4">Actions rapides</h3>
        <div className="flex gap-4">
          <button
            onClick={handleInitializeDefaultSubjects}
            className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-bold transition-colors"
          >
            {t('defaultSubjects.initialize_college')}
          </button>
          <button
            onClick={handleClearAllSubjects}
            className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-bold transition-colors"
          >
            {t('defaultSubjects.clear_all')}
          </button>
        </div>
        <p className="text-sm text-gray-600 mt-3">
          {t('defaultSubjects.clear_before_reinit')}
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-bold text-blue-900 mb-2">{t('defaultSubjects.about_defaults')}</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>* {t('defaultSubjects.defaults_info')}</li>
          <li>* {t('defaultSubjects.defaults_info2')}</li>
          <li>* {t('defaultSubjects.defaults_info3')}</li>
          <li>* {t('defaultSubjects.defaults_info4')}</li>
        </ul>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">
                {editingSubject ? 'Modifier la matière' : 'Ajouter une matière'}
              </h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom en français
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Ex: Mathématiques"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom en arabe
                  </label>
                  <input
                    type="text"
                    value={formData.name_ar}
                    onChange={(e) => setFormData({ ...formData, name_ar: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="الرياضيات"
                    dir="rtl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Code matière
                </label>
                <input
                  type="text"
                  value={formData.subject_code}
                  onChange={(e) => setFormData({ ...formData, subject_code: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
                  placeholder="Ex: MATH"
                  maxLength={10}
                />
              </div>

              {(Object.entries(LEVEL_CATEGORIES) as [LevelCategory, { label: string; levels: string[] }][]).map(([catKey, { label, levels }]) => (
                <div key={catKey}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Heures par semaine - {label}
                  </label>
                  <div className={`grid gap-3 ${levels.length <= 4 ? 'grid-cols-4' : 'grid-cols-5'}`}>
                    {levels.map(level => (
                      <div key={level}>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          {level}
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="10"
                          value={formData.coefficients[level] || 0}
                          onChange={(e) => setFormData({
                            ...formData,
                            coefficients: {
                              ...formData.coefficients,
                              [level]: parseInt(e.target.value) || 0
                            }
                          })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-center"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={handleSave}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold"
              >
                <Save className="w-5 h-5" />
                <span>{editingSubject ? 'Mettre à jour' : 'Ajouter'}</span>
              </button>
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-bold"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
