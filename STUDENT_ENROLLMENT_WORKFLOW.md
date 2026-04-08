# Flux de Gestion des Inscriptions d'Élèves

## Vue d'ensemble

Ce document explique comment le système gère les élèves et leurs inscriptions par année scolaire, **sans jamais recréer d'identifiants**.

## Principe fondamental

**Un élève = Un compte permanent**
- L'élève garde le même `user.id` et `student.id` toute sa scolarité
- Seules les **inscriptions** (`class_enrollments`) changent d'année en année

## Création d'un nouvel élève

### Étapes lors de la création

Quand un administrateur crée un élève via l'interface :

1. **Création du compte permanent** (dans `users` et `students`)
   ```sql
   INSERT INTO users (id, first_name, last_name, role, school_id, ...)
   INSERT INTO students (id, date_of_birth, gender)
   ```

2. **SI une classe est sélectionnée** → Création automatique de l'inscription
   ```sql
   INSERT INTO class_enrollments (
     student_id,
     class_id,
     school_year_id,  -- Année scolaire active !
     enrolled_at
   )
   ```

3. **SI pas de classe sélectionnée** → L'élève existe mais n'a pas d'inscription pour l'année active

### Code concerné

**Fichier : `Students.tsx` (lignes 830-856)**
```typescript
// Création du compte permanent
await supabase.from('students').insert({
  id: studentData.id,
  date_of_birth: formData.date_of_birth || null,
  gender: formData.gender
});

// Création de l'inscription SI une classe est fournie
if (formData.class_id) {
  const { data: classData } = await supabase
    .from('classes')
    .select('school_year_id')
    .eq('id', formData.class_id)
    .single();

  await supabase.from('class_enrollments').insert({
    student_id: studentData.id,
    class_id: formData.class_id,
    school_year_id: classData?.school_year_id,
    enrolled_at: new Date().toISOString()
  });
}
```

## Duplication d'élèves vers une nouvelle année

Quand on duplique des élèves vers une nouvelle année scolaire :

1. **Aucun nouveau compte créé** - On réutilise les mêmes `student_id`
2. **Nouvelles inscriptions créées** dans `class_enrollments` pour la nouvelle année
3. Les élèves progressent vers le niveau supérieur (2AM → 3AM)

### Fonction de duplication automatique

```sql
SELECT duplicate_school_year_with_progression(
  'source-year-uuid',
  '2025-2026',
  '2025-09-01'::date,
  '2026-06-30'::date
);
```

Cette fonction :
- Crée les nouvelles classes avec progression de niveau
- Crée de nouvelles inscriptions pour les élèves
- **NE TOUCHE PAS aux comptes utilisateur**

## Import en masse d'élèves

**Fichier : `BulkStudentImport.tsx` (lignes 219-244)**

Lors d'un import CSV :

1. Pour chaque ligne du CSV :
   - Création du compte permanent
   - **SI la colonne "classe" est remplie** → création de l'inscription pour l'année active
   - **SI la colonne "classe" est vide** → élève créé sans inscription

```typescript
await supabase.from('students').insert({
  id: studentData.id,
  date_of_birth: row.dateOfBirth || null,
  gender: row.gender === 'F' ? 'F' : 'M'
});

if (classId) {  // Classe fournie dans le CSV
  await supabase.from('class_enrollments').insert({
    student_id: studentData.id,
    class_id: classId,
    school_year_id: classData?.school_year_id,
    enrolled_at: new Date().toISOString()
  });
}
```

## Affichage des élèves

### Comportement actuel

**Tous les élèves de l'école sont affichés**, peu importe s'ils ont une inscription pour l'année active.

**Fichier : `Students.tsx` (lignes 216-319)**

```typescript
// 1. Charge TOUS les élèves de l'école
const { data: studentsData } = await supabase
  .from('students')
  .select('...')
  .eq('users.school_id', school!.id);

// 2. Charge les inscriptions UNIQUEMENT pour l'année active
const { data: enrollments } = await supabase
  .from('class_enrollments')
  .select('...')
  .eq('school_year_id', activeYear.id)
  .in('student_id', studentIds);

// 3. Affiche tous les élèves :
//    - Ceux avec enrollment → affichent leur classe
//    - Ceux sans enrollment → pas de classe affichée
```

### Résultat visuel

| Élève | Année active | Inscription | Affichage |
|-------|--------------|-------------|-----------|
| Ahmed | 2024-2025 | Oui → 3AM A | Affiché avec classe "3AM A" |
| Fatima | 2024-2025 | Non | Affiché sans classe |
| Yacine | 2024-2025 | Oui → 1AS Sciences | Affiché avec classe "1AS Sciences" |

### Pourquoi ce choix ?

**Avantages :**
1. Permet de voir tous les élèves de l'école
2. Identifie facilement les élèves sans classe assignée
3. Permet d'assigner une classe aux élèves oubliés
4. Conserve la visibilité sur tous les comptes actifs

**Alternative possible :**
Filtrer pour ne montrer que les élèves avec inscription pour l'année active :
```typescript
// Filtrer après le mapping
const activeStudents = formattedStudents.filter(s => s.class_id);
```

## Modification de classe d'un élève

Quand on change la classe d'un élève pour l'année en cours :

**Fichier : `Students.tsx` (lignes 923-940)**

```typescript
// 1. Supprimer l'ancienne inscription pour cette année
await supabase
  .from('class_enrollments')
  .delete()
  .eq('student_id', selectedStudent.id)
  .eq('school_year_id', activeYear!.id);

// 2. Créer la nouvelle inscription
if (formData.class_id) {
  await supabase.from('class_enrollments').insert({
    student_id: selectedStudent.id,
    class_id: formData.class_id,
    school_year_id: activeYear!.id,
    enrolled_at: new Date().toISOString()
  });
}
```

**Important :** Cela ne supprime que l'inscription pour l'année active. Les inscriptions des années précédentes sont conservées pour l'historique.

## Scénarios courants

### Scénario 1 : Élève qui progresse normalement

```
Action : Créer année 2025-2026 et dupliquer les élèves

Base de données :
- user.id = abc123 (inchangé)
- student.id = abc123 (inchangé)

class_enrollments :
  2024-2025 : abc123 → 2AM A
  2025-2026 : abc123 → 3AM A  (nouvelle ligne)
```

### Scénario 2 : Élève qui redouble

```
Action : Lors de la duplication, assigner manuellement à la même classe

Base de données :
- user.id = def456 (inchangé)
- student.id = def456 (inchangé)

class_enrollments :
  2024-2025 : def456 → 3AM A
  2025-2026 : def456 → 3AM A  (redoublement)
```

### Scénario 3 : Élève qui arrive en cours d'année

```
Action : Créer l'élève avec une classe pour l'année active

Base de données :
- user.id = ghi789 (nouveau)
- student.id = ghi789 (nouveau)

class_enrollments :
  2024-2025 : ghi789 → 2AM B  (première inscription)
```

### Scénario 4 : Élève sans classe assignée

```
Action : Créer l'élève SANS sélectionner de classe

Base de données :
- user.id = jkl012 (nouveau)
- student.id = jkl012 (nouveau)

class_enrollments :
  (aucune ligne pour 2024-2025)

Résultat :
- Visible dans la liste des élèves
- Aucune classe affichée
- Peut être assigné à une classe plus tard
```

## Statistiques actuelles

D'après la base de données :
- **40 élèves** dans la table `students` (comptes permanents)
- **34 inscriptions** dans `class_enrollments`
- **6 élèves** sans inscription pour une année scolaire (visible mais sans classe)

## Points clés à retenir

1. **Comptes permanents** : Les élèves ne sont jamais supprimés ni recréés
2. **Inscriptions flexibles** : Un élève peut avoir 0, 1 ou plusieurs inscriptions
3. **Historique complet** : Toutes les inscriptions passées sont conservées
4. **Création conditionnelle** : L'inscription est créée **SI ET SEULEMENT SI** une classe est fournie
5. **Affichage inclusif** : Tous les élèves sont visibles, avec ou sans classe

## Requête pour vérifier les élèves sans inscription

```sql
SELECT
  u.first_name,
  u.last_name,
  u.email,
  COUNT(ce.id) as total_enrollments
FROM students s
JOIN users u ON s.id = u.id
LEFT JOIN class_enrollments ce ON s.id = ce.student_id
WHERE u.school_id = 'votre-school-id'
GROUP BY u.id, u.first_name, u.last_name, u.email
ORDER BY total_enrollments ASC, u.first_name;
```

Résultat :
- `total_enrollments = 0` → Élève jamais inscrit dans aucune classe
- `total_enrollments >= 1` → Élève avec historique d'inscriptions

## Conclusion

Le système actuel garantit :
- Conservation des identifiants élèves
- Historique complet des parcours scolaires
- Flexibilité dans la gestion des classes
- Création automatique des inscriptions quand une classe est fournie
- Visibilité sur tous les élèves, assignés ou non
