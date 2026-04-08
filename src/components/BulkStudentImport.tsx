import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, X, Download, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useSchoolYear } from '../contexts/SchoolYearContext';

interface BulkStudentImportProps {
  onClose: () => void;
  onSuccess: () => void;
  classes: Array<{ id: string; name: string; level: string }>;
}

interface ImportRow {
  firstName: string;
  lastName: string;
  gender: string;
  dateOfBirth?: string;
  phone?: string;
  address?: string;
  className?: string;
  parentEmail: string;
  parentFirstName?: string;
  parentLastName?: string;
  parentPhone?: string;
}

interface ImportResult {
  success: boolean;
  row: number;
  studentName: string;
  username?: string;
  password?: string;
  parentUsername?: string;
  parentPassword?: string;
  error?: string;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export default function BulkStudentImport({ onClose, onSuccess, classes }: BulkStudentImportProps) {
  const { t } = useTranslation();
  const { school } = useAuth();
  const { activeYear } = useSchoolYear();
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState({ current: 0, total: 0 });
  const [results, setResults] = useState<ImportResult[]>([]);
  const [showResults, setShowResults] = useState(false);

  const handleDownloadTemplate = () => {
    const headers = [
      'Prénom',
      'Nom',
      'Genre (M/F)',
      'Date de naissance (AAAA-MM-JJ)',
      'Téléphone élève',
      'Adresse',
      'Classe',
      'Email parent *',
      'Prénom parent',
      'Nom parent',
      'Téléphone parent'
    ];

    const examples = [
      ['Ahmed', 'Alami', 'M', '2010-05-15', '0612345678', '123 Rue Hassan II, Casablanca', '6ème A', 'parent.alami@example.com', 'Fatima', 'Alami', '0612345679'],
      ['Sara', 'Benani', 'F', '2011-08-22', '0698765432', '456 Avenue Mohammed V, Rabat', '5ème B', 'parent.benani@example.com', 'Mohammed', 'Benani', '0698765433'],
      ['Youssef', 'El Idrissi', 'M', '2010-12-10', '', '', '6ème A', 'parent.elidrissi@example.com', '', '', '']
    ];

    const csvContent = [
      headers.join(','),
      ...examples.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'template_import_eleves.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv')) {
        alert('Veuillez sélectionner un fichier CSV');
        return;
      }
      setFile(selectedFile);
      setResults([]);
      setShowResults(false);
    }
  };

  const parseCSV = (text: string): ImportRow[] => {
    const lines = text.split('\n').filter(line => line.trim());
    const rows: ImportRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const values: string[] = [];
      let current = '';
      let inQuotes = false;

      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current.trim());

      if (values.length >= 8) {
        const row: ImportRow = {
          firstName: values[0] || '',
          lastName: values[1] || '',
          gender: values[2] || 'M',
          dateOfBirth: values[3] || undefined,
          phone: values[4] || undefined,
          address: values[5] || undefined,
          className: values[6] || undefined,
          parentEmail: values[7] || '',
          parentFirstName: values[8] || undefined,
          parentLastName: values[9] || undefined,
          parentPhone: values[10] || undefined,
        };

        if (row.firstName && row.lastName && row.parentEmail) {
          rows.push(row);
        }
      }
    }

    return rows;
  };

  const handleImport = async () => {
    if (!file || !school) return;

    try {
      setImporting(true);
      const text = await file.text();
      const rows = parseCSV(text);

      if (rows.length === 0) {
        alert('Aucune donnée valide trouvée dans le fichier');
        return;
      }

      const importResults: ImportResult[] = [];
      setImportProgress({ current: 0, total: rows.length });

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowNumber = i + 2;
        setImportProgress({ current: i + 1, total: rows.length });

        try {
          let classId: string | null = null;
          if (row.className) {
            const matchingClass = classes.find(c =>
              c.name.toLowerCase() === row.className?.toLowerCase()
            );
            if (matchingClass) {
              classId = matchingClass.id;
            }
          }

          const { data: studentResult, error: studentRpcError } = await supabase.rpc('create_user_with_credentials', {
            p_first_name: row.firstName,
            p_last_name: row.lastName,
            p_email: row.parentEmail.trim().toLowerCase(),
            p_school_id: school.id,
            p_role: 'student',
            p_gender: row.gender === 'F' ? 'F' : 'M',
            p_date_of_birth: row.dateOfBirth || null,
            p_phone: row.phone || null,
            p_address: row.address || null,
            p_parent_first_name: row.parentFirstName || 'Parent',
            p_parent_last_name: row.parentLastName || 'de ' + row.lastName
          });

          if (studentRpcError) throw studentRpcError;
          const studentData = studentResult as any;

          const { error: enrollError } = await supabase
            .from('class_enrollments')
            .insert({
              student_id: studentData.id,
              class_id: classId || null,
              school_year_id: activeYear!.id,
              enrolled_at: new Date().toISOString()
            });

          if (enrollError) throw enrollError;

          if (row.parentEmail) {
            try {
              const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-welcome-email`;
              await fetch(apiUrl, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
                },
                body: JSON.stringify({
                  parentEmail: row.parentEmail.trim().toLowerCase(),
                  parentName: row.parentFirstName ? `${row.parentFirstName} ${row.parentLastName || row.lastName}` : `Parent de ${row.firstName}`,
                  parentUsername: studentData.parent_username || undefined,
                  parentPassword: studentData.parent_temporary_password || undefined,
                  studentName: `${row.firstName} ${row.lastName}`,
                  studentUsername: studentData.username,
                  studentPassword: studentData.temporary_password,
                  schoolName: school.name,
                }),
              });
              await delay(2000);
            } catch (emailError) {
              console.error('Email send error (non-blocking):', emailError);
            }
          }

          importResults.push({
            success: true,
            row: rowNumber,
            studentName: `${row.firstName} ${row.lastName}`,
            username: studentData.username,
            password: studentData.temporary_password,
            parentUsername: studentData.parent_username || undefined,
            parentPassword: studentData.parent_temporary_password || undefined,
          });
        } catch (error: any) {
          console.error(`Error importing row ${rowNumber}:`, error);
          importResults.push({
            success: false,
            row: rowNumber,
            studentName: `${row.firstName} ${row.lastName}`,
            error: error.message
          });
        }
      }

      setResults(importResults);
      setShowResults(true);

      const successCount = importResults.filter(r => r.success).length;
      if (successCount > 0) {
        onSuccess();
      }
    } catch (error: any) {
      console.error('Import error:', error);
      alert(`Erreur lors de l'import: ${error.message}`);
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadResults = () => {
    const headers = ['Ligne', 'Élève', 'Statut', 'Identifiant élève', 'Mot de passe élève', 'Identifiant parent', 'Mot de passe parent', 'Erreur'];
    const rows = results.map(result => [
      result.row,
      result.studentName,
      result.success ? 'Succès' : 'Échec',
      result.username || '',
      result.password || '',
      result.parentUsername || '',
      result.parentPassword || '',
      result.error || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'resultats_import_eleves.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (showResults) {
    const successCount = results.filter(r => r.success).length;
    const errorCount = results.filter(r => !r.success).length;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold text-slate-900">Résultats de l'import</h3>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-bold text-green-900">Réussis</span>
              </div>
              <div className="text-3xl font-bold text-green-600">{successCount}</div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <span className="font-bold text-red-900">Échecs</span>
              </div>
              <div className="text-3xl font-bold text-red-600">{errorCount}</div>
            </div>
          </div>

          <div className="mb-6 max-h-96 overflow-y-auto border border-slate-200 rounded-lg">
            <table className="w-full">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600">Ligne</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600">Élève</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600">Statut</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600">Identifiants élève</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600">Identifiants parent</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600">Erreur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((result, idx) => (
                  <tr key={idx} className={result.success ? 'bg-white' : 'bg-red-50'}>
                    <td className="px-4 py-3 text-sm">{result.row}</td>
                    <td className="px-4 py-3 text-sm font-medium">{result.studentName}</td>
                    <td className="px-4 py-3">
                      {result.success ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Succès
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800">
                          <AlertCircle className="w-3 h-3 mr-1" />
                          Échec
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {result.success && result.username && result.password ? (
                        <div className="text-xs space-y-1">
                          <div className="font-mono text-slate-900">{result.username}</div>
                          <div className="font-mono text-red-600">{result.password}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {result.success && result.parentUsername ? (
                        <div className="text-xs space-y-1">
                          <div className="font-mono text-slate-900">{result.parentUsername}</div>
                          <div className="font-mono text-red-600">{result.parentPassword}</div>
                        </div>
                      ) : result.success ? (
                        <span className="text-xs text-slate-500">Compte existant</span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-red-600">{result.error || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex space-x-3">
            <button
              onClick={handleDownloadResults}
              className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-bold"
            >
              <Download className="w-5 h-5" />
              <span>Télécharger les résultats (CSV)</span>
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 font-bold"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-2xl w-full">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-slate-900">Import en masse d'élèves</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h4 className="font-bold text-blue-900 mb-2">Instructions</h4>
          <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
            <li>Téléchargez le template CSV ci-dessous</li>
            <li>Remplissez les informations des élèves dans le fichier</li>
            <li>Les colonnes obligatoires sont: Prénom, Nom, Genre, Email parent</li>
            <li>Le nom de la classe doit correspondre exactement à une classe existante</li>
            <li>Les comptes parents seront créés automatiquement s'ils n'existent pas</li>
            <li>Uploadez le fichier complété</li>
          </ol>
        </div>

        <div className="mb-6">
          <button
            onClick={handleDownloadTemplate}
            className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-bold w-full justify-center"
          >
            <Download className="w-5 h-5" />
            <span>Télécharger le template CSV</span>
          </button>
        </div>

        <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 mb-6">
          <div className="text-center">
            <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <label className="cursor-pointer">
              <span className="text-blue-600 hover:text-blue-700 font-bold">
                Cliquez pour sélectionner un fichier
              </span>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            <p className="text-sm text-slate-500 mt-2">Format accepté: CSV</p>
            {file && (
              <div className="mt-4 p-3 bg-slate-50 rounded-lg">
                <p className="text-sm font-medium text-slate-900">{file.name}</p>
                <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(2)} KB</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={handleImport}
            disabled={!file || importing}
            className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold disabled:bg-slate-300 disabled:cursor-not-allowed"
          >
            {importing ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                <span>Import en cours... {importProgress.current}/{importProgress.total}</span>
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                <span>Importer les élèves</span>
              </>
            )}
          </button>
          <button
            onClick={onClose}
            disabled={importing}
            className="px-6 py-3 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 font-bold disabled:opacity-50"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}
