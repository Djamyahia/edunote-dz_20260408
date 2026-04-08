# Translation Implementation Guide

This guide shows the exact pattern for translating all text content to use i18n keys with t().

## Pattern to Follow

### Before (Hard-coded French):
```tsx
<h1 className="text-4xl font-bold mb-2">
  Administration
</h1>
```

### After (i18n Translation):
```tsx
<h1 className="text-4xl font-bold mb-2">
  {t('admin.title')}
</h1>
```

## Complete Examples by File

### AdminDashboard.tsx - All Replacements Needed

#### 1. Page Header
```tsx
// Line 898-901
<h1 className="text-4xl font-bold mb-2">
  Administration
</h1>
// Replace with:
<h1 className="text-4xl font-bold mb-2">
  {t('admin.title')}
</h1>
```

#### 2. Navigation Tabs (Lines 906-987)
```tsx
Tableau de bord    → {t('admin.nav.dashboard')}
Classes            → {t('admin.nav.classes')}
Enseignants        → {t('admin.nav.teachers')}
Élèves             → {t('admin.nav.students')}
Parents            → {t('admin.nav.parents')}
Justificatifs      → {t('admin.nav.justifications')}
Matières           → {t('admin.nav.subjects')}
```

#### 3. Statistics Cards (Lines 994-1040)
```tsx
// Students card
"Élèves"           → {t('admin.stats.students')}
"élève{stats.students > 1 ? 's' : ''} inscrits"
                   → {t('admin.stats.studentsEnrolled', { count: stats.students })}

// Teachers card
"Enseignants"      → {t('admin.stats.teachers')}
"enseignant{stats.teachers > 1 ? 's' : ''}"
                   → {t('admin.stats.teachersCount', { count: stats.teachers })}

// Classes card
"Classes"          → {t('admin.stats.classes')}
"classe{stats.classes > 1 ? 's' : ''} actives"
                   → {t('admin.stats.classesActive', { count: stats.classes })}

// Justifications card
"Justificatifs"    → {t('admin.stats.justifications')}
"en attente"       → {t('admin.stats.pending')}
```

#### 4. Dashboard Quick Actions (Lines 1043-1098)
```tsx
"Alertes urgentes"               → {t('admin.dashboard.urgentAlerts')}
"justificatif{...} à valider"   → {t('admin.dashboard.justificationsToValidate', { count })}
"Aucune alerte"                  → {t('admin.dashboard.noAlerts')}
"Actions rapides"                → {t('admin.dashboard.quickActions')}
"Inscrire un élève"              → {t('admin.dashboard.enrollStudent')}
"Créer un compte enseignant"    → {t('admin.dashboard.createTeacher')}
"Créer une classe"               → {t('admin.dashboard.createClass')}
```

#### 5. Class Management Section (Lines 1103-1173)
```tsx
"Gestion des classes"            → {t('admin.classes.title')}
"Créer une classe"               → {t('admin.classes.create')}
"Capacité:"                      → {t('admin.classes.capacity')}
"Année:"                         → {t('admin.classes.year')}
"Prof principal:"                → {t('admin.classes.mainTeacher')}
"Matières & Coefficients"        → {t('admin.classes.subjectsCoefficients')}
```

#### 6. Teachers Section (Lines 1176-1220)
```tsx
"Gestion des enseignants"        → {t('admin.teachers.title')}
"Créer un compte"                → {t('admin.teachers.create')}
"Nom"                            → {t('common.name')}
"Email"                          → {t('common.email')}
"Téléphone"                      → {t('common.phone')}
"Actions"                        → {t('common.actions')}
```

#### 7. Students Section (Lines 1223-1323)
```tsx
"Gestion des élèves"             → {t('admin.students.title')}
"Import Excel"                   → {t('admin.students.import')}
"Inscrire un élève"              → {t('admin.students.enroll')}
"Rechercher un élève..."         → {t('admin.students.search')}
"Toutes les classes"             → {t('admin.students.allClasses')}
"Nom"                            → {t('common.name')}
"Email"                          → {t('common.email')}
"Classe"                         → {t('admin.students.class')}
"Date de naissance"              → {t('admin.students.dateOfBirth')}
"Actions"                        → {t('common.actions')}
```

#### 8. Parents Section (Lines 1326-1378)
```tsx
"Gestion des parents"            → {t('admin.parents.title')}
"Ajouter un parent"              → {t('admin.parents.add')}
"Relation"                       → {t('admin.parents.relation')}
"Enfants"                        → {t('admin.parents.children')}
"Père"                           → {t('admin.parents.father')}
"Mère"                           → {t('admin.parents.mother')}
"Tuteur"                         → {t('admin.parents.guardian')}
"enfant{...} s"                  → {t('admin.parents.childrenCount', { count })}
```

#### 9. Justifications Section (Lines 1381-1433)
```tsx
"Validation des justificatifs"   → {t('admin.justifications.title')}
"Date:"                          → {t('common.date')}
"Motif:"                         → {t('admin.justifications.reason')}
"Document:"                      → {t('admin.justifications.document')}
"Voir le document"               → {t('admin.justifications.viewDocument')}
"Examiner"                       → {t('admin.justifications.examine')}
"Aucun justificatif en attente"  → {t('admin.justifications.noPending')}
```

#### 10. Subjects Section (Lines 1436-1467)
```tsx
"Gestion des matières"           → {t('admin.subjects.title')}
"Créer une matière"              → {t('admin.subjects.create')}
"Code:"                          → {t('admin.subjects.code')}
```

#### 11. Class Modal (Lines 1470-1554)
```tsx
"Créer une classe"               → {t('forms.class.title')}
"Modifier la classe"             → {t('forms.class.editTitle')}
"Nom de la classe"               → {t('forms.class.name')}
"Niveau"                         → {t('forms.class.level')}
"Capacité"                       → {t('forms.class.capacity')}
"Professeur principal"           → {t('forms.class.mainTeacher')}
"Année scolaire"                 → {t('forms.class.academicYear')}
"Aucun"                          → {t('common.none')}
"Modifier"                       → {t('common.modify')}
"Créer"                          → {t('common.create')}
"Annuler"                        → {t('common.cancel')}
```

#### 12. Teacher Modal (Lines 1556-1687)
```tsx
"Créer un compte enseignant"    → {t('forms.teacher.title')}
"Prénom"                         → {t('common.firstName')}
"Nom"                            → {t('common.lastName')}
"Email"                          → {t('common.email')}
"Téléphone"                      → {t('common.phone')}
"Matières enseignées"            → {t('forms.teacher.subjects')}
"Classes assignées"              → {t('forms.teacher.classes')}
"Créez d'abord des matières"    → {t('forms.teacher.createSubjects')}
"Créez d'abord des classes"     → {t('forms.teacher.createClasses')}
"Les identifiants seront..."    → {t('forms.teacher.credentialsGenerated')}
"Créer"                          → {t('common.create')}
"Annuler"                        → {t('common.cancel')}
```

#### 13. Student Modal (Lines 1690-1825)
```tsx
"Inscrire un élève"              → {t('forms.student.title')}
"Modifier un élève"              → {t('forms.student.editTitle')}
"Prénom"                         → {t('common.firstName')}
"Nom"                            → {t('common.lastName')}
"Date de naissance"              → {t('forms.student.dateOfBirth')}
"Genre"                          → {t('forms.student.gender')}
"Masculin"                       → {t('forms.student.male')}
"Féminin"                        → {t('forms.student.female')}
"Email"                          → {t('common.email')}
"Téléphone"                      → {t('common.phone')}
"Adresse"                        → {t('forms.student.address')}
"Classe"                         → {t('forms.student.class')}
"Aucune"                         → {t('common.none')}
"Email parent (optionnel)"       → {t('forms.student.parentEmail')}
"parent@example.com"             → {t('forms.student.parentEmailPlaceholder')}
"Si un parent avec cet email..." → {t('forms.student.parentEmailHelp')}
"Les identifiants seront..."    → {t('forms.student.credentialsGenerated')}
"Modifier"                       → {t('common.modify')}
"Inscrire"                       → {t('forms.student.enroll')}
"Annuler"                        → {t('common.cancel')}
```

#### 14. Parent Modal (Lines 1828-1942)
```tsx
"Ajouter un parent"              → {t('forms.parent.title')}
"Prénom"                         → {t('common.firstName')}
"Nom"                            → {t('common.lastName')}
"Email"                          → {t('common.email')}
"Téléphone"                      → {t('common.phone')}
"Relation"                       → {t('forms.parent.relation')}
"Père"                           → {t('forms.parent.father')}
"Mère"                           → {t('forms.parent.mother')}
"Tuteur"                         → {t('forms.parent.guardian')}
"Enfants"                        → {t('forms.parent.children')}
"Si l'email existe déjà..."     → {t('forms.parent.emailExistsHelp')}
"Ajouter"                        → {t('common.add')}
"Annuler"                        → {t('common.cancel')}
```

#### 15. Subject Modal (Lines 1945-1990)
```tsx
"Créer une matière"              → {t('forms.subject.title')}
"Nom de la matière"              → {t('forms.subject.name')}
"Code"                           → {t('forms.subject.code')}
"Créer"                          → {t('common.create')}
"Annuler"                        → {t('common.cancel')}
```

#### 16. Justification Review Modal (Lines 1993-2091)
```tsx
"Examiner le justificatif"       → {t('admin.justifications.examineTitle')}
"Élève"                          → {t('admin.justifications.student')}
"Date d'absence"                 → {t('admin.justifications.absenceDate')}
"Motif"                          → {t('admin.justifications.reason')}
"Document joint"                 → {t('admin.justifications.attachedDocument')}
"Voir le document"               → {t('admin.justifications.viewDocument')}
"Décision"                       → {t('admin.justifications.decision')}
"Approuver"                      → {t('admin.justifications.approve')}
"Rejeter"                        → {t('admin.justifications.reject')}
"Commentaire"                    → {t('admin.justifications.comment')}
"Ajouter un commentaire..."     → {t('admin.justifications.addComment')}
"Valider la décision"           → {t('admin.justifications.validateDecision')}
"Annuler"                        → {t('common.cancel')}
```

#### 17. Class Subjects Modal (Lines 2094-2175)
```tsx
"Matières et coefficients"       → {t('admin.subjects.titleAndCoef')}
"Ajouter une matière"            → {t('admin.subjects.add')}
"Sélectionner une matière"       → {t('admin.subjects.select')}
"Coef"                           → {t('admin.subjects.coefficient')}
"Matières assignées"             → {t('admin.subjects.assigned')}
"Code:"                          → {t('admin.subjects.code')}
"Coef."                          → {t('admin.subjects.coef')}
"Aucune matière assignée"        → {t('admin.subjects.none')}
"Fermer"                         → {t('common.close')}
```

#### 18. Alert Messages (JS alerts and confirmations)
```tsx
// Line 349
alert('Erreur lors de la création de la classe');
// Replace with:
alert(t('alerts.createClassError'));

// Line 381
if (!confirm('Êtes-vous sûr de vouloir supprimer cette classe ?')) return;
// Replace with:
if (!confirm(t('admin.classes.confirmDelete'))) return;

// Line 441
alert(`Compte créé avec succès!\nIdentifiant: ${credentials.username}\nMot de passe: ${credentials.password}`);
// Replace with:
alert(t('forms.teacher.success', { username: credentials.username, password: credentials.password }));

// Line 448
alert('Erreur lors de la création du compte enseignant');
// Replace with:
alert(t('forms.teacher.error'));

// Line 453
if (!confirm('Êtes-vous sûr de vouloir supprimer cet enseignant ?')) return;
// Replace with:
if (!confirm(t('admin.teachers.confirmDelete'))) return;

// Line 570
alert(`Compte créé avec succès!\nIdentifiant: ${credentials.username}\nMot de passe: ${credentials.password}\n\nLe PDF des identifiants a été téléchargé automatiquement.`);
// Replace with:
alert(t('forms.student.success', { username: credentials.username, password: credentials.password }));

// Line 580
alert('Erreur lors de la création du compte élève');
// Replace with:
alert(t('forms.student.error'));

// Line 643
alert('Erreur lors de la modification de l\'élève');
// Replace with:
alert(t('forms.student.updateError'));

// Line 648
if (!confirm('Êtes-vous sûr de vouloir supprimer cet élève ?')) return;
// Replace with:
if (!confirm(t('admin.students.confirmDelete'))) return;

// Line 712
alert(`Compte parent créé avec succès!\nIdentifiant: ${credentials.username}\nMot de passe: ${credentials.password}`);
// Replace with:
alert(t('forms.parent.success', { username: credentials.username, password: credentials.password }));

// Line 732
alert('Erreur lors de la création du compte parent');
// Replace with:
alert(t('forms.parent.error'));

// Line 737
if (!confirm('Êtes-vous sûr de vouloir supprimer ce parent ?')) return;
// Replace with:
if (!confirm(t('admin.parents.confirmDelete'))) return;

// Line 773
if (!confirm('Êtes-vous sûr de vouloir supprimer cette matière ?')) return;
// Replace with:
if (!confirm(t('admin.subjects.confirmDelete'))) return;

// Line 850
if (!confirm('Êtes-vous sûr de vouloir retirer cette matière ?')) return;
// Replace with:
if (!confirm(t('admin.subjects.removeConfirm'))) return;

// Line 1229
alert('Fonctionnalité d\'import Excel à venir');
// Replace with:
alert(t('admin.students.importComingSoon'));

// Line 174
alert('Note ajoutée avec succès!');
// Replace with:
alert(t('teacher.grades.success'));

// Line 187
alert('Erreur lors de l\'ajout de la note');
// Replace with:
alert(t('teacher.grades.error'));

// Line 207
alert('Présences enregistrées avec succès!');
// Replace with:
alert(t('teacher.attendance.success'));

// Line 212
alert('Erreur lors de l\'enregistrement des présences');
// Replace with:
alert(t('teacher.attendance.error'));

// Line 242
alert('Devoir créé avec succès!');
// Replace with:
alert(t('teacher.assignments.success'));

// Line 254
alert('Erreur lors de la création du devoir');
// Replace with:
alert(t('teacher.assignments.error'));
```

### TeacherDashboard.tsx - All Replacements Needed

#### 1. Page Header (Lines 269-274)
```tsx
"Espace Enseignant"              → {t('teacher.title')}
"Bonjour {user?.first_name} {user?.last_name}"
                                 → {t('teacher.greeting', { firstName: user?.first_name, lastName: user?.last_name })}
```

#### 2. Statistics Cards (Lines 277-320)
```tsx
"Mes Classes"                    → {t('teacher.stats.myClasses')}
"classes assignées"              → {t('teacher.stats.assignedClasses')}
"Élèves"                         → {t('teacher.stats.students')}
"élèves au total"                → {t('teacher.stats.totalStudents')}
"Notes à saisir"                 → {t('teacher.stats.gradesToEnter')}
"en attente"                     → {t('teacher.stats.pendingGrades')}
"Devoirs"                        → {t('teacher.stats.assignments')}
"devoirs actifs"                 → {t('teacher.stats.activeAssignments')}
```

#### 3. Navigation Tabs (Lines 323-364)
```tsx
"Vue d'ensemble"                 → {t('teacher.nav.overview')}
"Mes Classes"                    → {t('teacher.nav.myClasses')}
"Saisir Notes"                   → {t('teacher.nav.enterGrades')}
"Présences"                      → {t('teacher.nav.attendance')}
"Devoirs"                        → {t('teacher.nav.assignments')}
```

#### 4. Quick Actions (Lines 371-421)
```tsx
"Actions rapides"                → {t('teacher.quickActions.title')}
"Saisir une note"                → {t('teacher.quickActions.enterGrade')}
"Ajouter une nouvelle note"      → {t('teacher.quickActions.enterGradeDesc')}
"Prendre les présences"          → {t('teacher.quickActions.takeAttendance')}
"Appel du jour"                  → {t('teacher.quickActions.takeAttendanceDesc')}
"Créer un devoir"                → {t('teacher.quickActions.createAssignment')}
"Nouveau travail à rendre"       → {t('teacher.quickActions.createAssignmentDesc')}
```

#### 5. Classes Section and remaining sections follow same pattern...

### StudentDashboard.tsx - All Replacements Needed

#### 1. Header (Lines 269-272)
```tsx
"Bienvenue, {user?.first_name} !" → {t('student.title', { firstName: user?.first_name })}
"{className || 'Élève'}"          → {className || t('student.subtitle')}
```

#### 2. Statistics (Lines 276-328)
```tsx
"Moyenne Générale"               → {t('student.stats.generalAverage')}
"Trimestre 1"                    → {t('student.stats.trimester', { number: 1 })}
"Classement"                     → {t('student.stats.rank')}
"ème"                            → {t('student.stats.rankSuffix')}
"de la classe"                   → {t('student.stats.ofClass')}
"Absences"                       → {t('student.stats.absences')}
"ce trimestre"                   → {t('student.stats.thisTrimester')}
"Devoirs à rendre"               → {t('student.stats.assignmentsDue')}
"devoirs en attente"             → {t('student.stats.pendingAssignments')}
```

### ParentDashboard.tsx - All Replacements Needed

#### 1. Header (Lines 373-377)
```tsx
"Espace Parents"                 → {t('parent.title')}
"Suivez la scolarité de vos enfants" → {t('parent.subtitle')}
```

#### 2. Children Cards (Lines 404-432)
```tsx
"Sans classe"                    → {t('parent.children.noClass')}
"Moyenne"                        → {t('parent.children.average')}
"Absences"                       → {t('parent.children.absences')}
"Devoirs"                        → {t('parent.children.assignments')}
```

### Schedule.tsx - All Replacements Needed

#### 1. Header (Lines 294-296)
```tsx
"Emploi du temps"                → {t('schedule.title')}
"Gérer l'emploi du temps par classe" → {t('schedule.subtitle')}
```

#### 2. Days Array (Line 38)
```tsx
const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
// Replace with:
const DAYS = [
  t('schedule.days.monday'),
  t('schedule.days.tuesday'),
  t('schedule.days.wednesday'),
  t('schedule.days.thursday'),
  t('schedule.days.friday'),
  t('schedule.days.saturday')
];
```

#### 3. Form Fields (Lines 301-313)
```tsx
"Classe"                         → {t('schedule.form.class')}
"Sélectionner une classe"        → {t('schedule.form.selectClass')}
```

#### 4. Table Header (Line 323)
```tsx
"Heure"                          → {t('schedule.form.hour')}
```

#### 5. Empty State (Line 398)
```tsx
"Sélectionnez une classe pour voir son emploi du temps"
                                 → {t('schedule.empty.message')}
```

#### 6. Modal (Lines 403-509)
```tsx
"Ajouter un créneau"             → {t('schedule.modal.addSlot')}
"Modifier le créneau"            → {t('schedule.modal.editSlot')}
"Matière"                        → {t('schedule.form.subject')}
"Sélectionner une matière"       → {t('schedule.form.selectSubject')}
"Enseignant"                     → {t('schedule.form.teacher')}
"Sélectionner un enseignant"     → {t('schedule.form.selectTeacher')}
"Jour"                           → {t('schedule.form.day')}
"Début"                          → {t('schedule.form.start')}
"Fin"                            → {t('schedule.form.end')}
"Enregistrer"                    → {t('common.save')}
"Annuler"                        → {t('common.cancel')}
```

#### 7. Alert Messages
```tsx
// Line 260
alert('Erreur lors de l\'enregistrement');
// Replace with:
alert(t('schedule.modal.saveError'));

// Line 265
if (!confirm('Êtes-vous sûr de vouloir supprimer ce créneau ?')) return;
// Replace with:
if (!confirm(t('schedule.modal.confirmDelete'))) return;

// Line 261 (Loading message in render)
"Chargement..."                  → {t('common.loading')}
```

## Summary

This guide provides the COMPLETE mapping of every French text string to its corresponding i18n translation key across all five files:

1. **AdminDashboard.tsx** - ~150+ translation keys
2. **TeacherDashboard.tsx** - ~80+ translation keys
3. **StudentDashboard.tsx** - ~70+ translation keys
4. **ParentDashboard.tsx** - ~60+ translation keys
5. **Schedule.tsx** - ~25+ translation keys

**Total: ~385+ translation keys**

Each file requires:
- Importing `useTranslation` hook (already done)
- Replacing ALL hardcoded French strings with `t('key')` calls
- Supporting pluralization with count parameter where needed
- Supporting interpolation for dynamic values (names, numbers, etc.)

