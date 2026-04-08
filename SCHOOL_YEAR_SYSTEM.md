# Système de Gestion par Année Scolaire

## Vue d'ensemble

EduNote DZ utilise un système de gestion par année scolaire qui **conserve tous les identifiants** et maintient un **historique complet** de la scolarité de chaque élève.

## Principes fondamentaux

### 1. Conservation des comptes utilisateur

**Les comptes sont PERMANENTS et ne sont JAMAIS recréés.**

- Un élève garde le même `user.id` et `student.id` pendant toute sa scolarité
- Un enseignant garde le même `user.id` à travers les années
- Les parents gardent les mêmes identifiants
- Seul l'administrateur peut désactiver un compte (`is_active = false`)

```sql
-- Structure de base (simplifiée)
users: {
  id: uuid (permanent),
  school_id: uuid,
  username: text (unique),
  email: text,
  role: 'admin' | 'teacher' | 'student' | 'parent',
  first_name: text,
  last_name: text,
  is_active: boolean
}

students: {
  id: uuid (référence à users.id - permanent),
  -- PLUS DE class_id ICI !
  date_of_birth: date,
  gender: 'M' | 'F',
  enrollment_date: date
}
```

### 2. Années scolaires (school_years)

Chaque école peut créer plusieurs années scolaires. Une seule année peut être active à la fois.

```sql
school_years: {
  id: uuid,
  school_id: uuid,
  name: text (ex: "2024-2025"),
  start_date: date,
  end_date: date,
  is_active: boolean (une seule active par école),
  created_at: timestamptz
}
```

### 3. Inscriptions par année (class_enrollments)

**C'est la table centrale du système.** Elle lie un élève à une classe pour une année scolaire spécifique.

```sql
class_enrollments: {
  id: uuid,
  student_id: uuid (référence à students.id),
  class_id: uuid (référence à classes.id),
  school_year_id: uuid (référence à school_years.id),
  enrolled_at: timestamptz,
  UNIQUE(student_id, class_id, school_year_id)
}
```

**Exemples de scénarios :**

#### Élève qui progresse normalement
```
2023-2024: Ahmed → 2AM (2ème Année Moyenne)
2024-2025: Ahmed → 3AM (3ème Année Moyenne)
2025-2026: Ahmed → 4AM (4ème Année Moyenne)
```
→ Même `student_id`, 3 lignes dans `class_enrollments`

#### Élève qui redouble
```
2023-2024: Amina → 3AM
2024-2025: Amina → 3AM (redoublement)
2025-2026: Amina → 4AM
```
→ Même `student_id`, 3 lignes dans `class_enrollments`

#### Élève qui change de section
```
2024-2025: Yacine → 1AS Sciences
2025-2026: Yacine → 2AS Lettres
```
→ Même `student_id`, 2 lignes dans `class_enrollments`

#### Élève sans classe assignée
```
2024-2025: Fatima → pas d'inscription dans class_enrollments
```
→ Le compte existe dans `users` et `students`, mais aucune ligne dans `class_enrollments` pour cette année

## Structure des données avec school_year_id

Toutes les tables académiques sont liées à `school_year_id` pour conserver l'historique :

### Tables avec school_year_id

| Table | Description | Lien avec school_year_id |
|-------|-------------|--------------------------|
| `classes` | Classes d'une année | Directement lié |
| `class_enrollments` | Inscriptions des élèves | Directement lié |
| `grades` | Notes des élèves | Lié pour historique |
| `attendances` | Présences/Absences | Lié pour historique |
| `report_cards` | Bulletins de notes | Lié pour historique |
| `assignments` | Devoirs | Lié pour historique |
| `schedules` | Emplois du temps | Lié pour historique |
| `teacher_assignments` | Affectations enseignants | Lié pour historique |
| `announcements` | Annonces | Lié pour historique |
| `messages` | Messages | Lié pour historique |

### Tables SANS school_year_id (permanentes)

| Table | Description | Pourquoi permanent |
|-------|-------------|--------------------|
| `users` | Comptes utilisateur | Identités permanentes |
| `students` | Profils élèves | Extension de users |
| `parent_students` | Relations parent-enfant | Relations familiales permanentes |
| `schools` | Établissements | Configuration école |
| `subjects` | Matières | Configuration école |

## Requêtes courantes

### 1. Obtenir la classe actuelle d'un élève

```sql
SELECT c.name, c.level
FROM class_enrollments ce
JOIN classes c ON ce.class_id = c.id
JOIN school_years sy ON ce.school_year_id = sy.id
WHERE ce.student_id = 'student-uuid'
AND sy.is_active = true;
```

### 2. Obtenir tous les élèves d'une classe pour l'année active

```sql
SELECT u.first_name, u.last_name, s.id
FROM students s
JOIN users u ON s.id = u.id
JOIN class_enrollments ce ON s.id = ce.student_id
JOIN school_years sy ON ce.school_year_id = sy.id
WHERE ce.class_id = 'class-uuid'
AND sy.is_active = true;
```

### 3. Obtenir l'historique complet d'un élève

```sql
SELECT
  sy.name as annee,
  c.name as classe,
  c.level as niveau,
  ce.enrolled_at
FROM class_enrollments ce
JOIN classes c ON ce.class_id = c.id
JOIN school_years sy ON ce.school_year_id = sy.id
WHERE ce.student_id = 'student-uuid'
ORDER BY sy.start_date DESC;
```

### 4. Obtenir tous les élèves de l'école (avec ou sans classe)

```sql
SELECT
  s.id,
  u.first_name,
  u.last_name,
  c.name as classe_actuelle,
  sy.name as annee_actuelle
FROM students s
JOIN users u ON s.id = u.id
LEFT JOIN class_enrollments ce ON s.id = ce.student_id
  AND ce.school_year_id = (
    SELECT id FROM school_years
    WHERE school_id = u.school_id AND is_active = true
  )
LEFT JOIN classes c ON ce.class_id = c.id
LEFT JOIN school_years sy ON ce.school_year_id = sy.id
WHERE u.school_id = 'school-uuid'
ORDER BY u.first_name;
```

### 5. Obtenir les notes d'un élève pour une année spécifique

```sql
SELECT
  g.grade_value,
  g.title,
  g.grade_type,
  g.date,
  sub.name as matiere,
  sy.name as annee
FROM grades g
JOIN subjects sub ON g.subject_id = sub.id
JOIN school_years sy ON g.school_year_id = sy.id
WHERE g.student_id = 'student-uuid'
AND g.school_year_id = 'school-year-uuid'
ORDER BY g.date DESC;
```

## Vue helper

Une vue `student_current_classes` est disponible pour simplifier les requêtes :

```sql
CREATE VIEW student_current_classes AS
SELECT
  s.id as student_id,
  ce.class_id,
  ce.school_year_id,
  sy.name as school_year_name,
  sy.is_active,
  c.name as class_name,
  c.level as class_level,
  ce.enrolled_at
FROM students s
LEFT JOIN class_enrollments ce ON s.id = ce.student_id
LEFT JOIN school_years sy ON ce.school_year_id = sy.id
LEFT JOIN classes c ON ce.class_id = c.id;
```

Utilisation :
```sql
-- Classe actuelle d'un élève
SELECT * FROM student_current_classes
WHERE student_id = 'student-uuid' AND is_active = true;

-- Historique complet
SELECT * FROM student_current_classes
WHERE student_id = 'student-uuid'
ORDER BY school_year_name DESC;
```

## Flux de travail pour une nouvelle année scolaire

### 1. Créer la nouvelle année scolaire

```sql
INSERT INTO school_years (school_id, name, start_date, end_date, is_active)
VALUES ('school-uuid', '2025-2026', '2025-09-01', '2026-06-30', false);
```

### 2. Créer les nouvelles classes

```sql
INSERT INTO classes (school_id, name, level, school_year_id)
VALUES
  ('school-uuid', '1AM A', '1AM', 'new-year-uuid'),
  ('school-uuid', '2AM A', '2AM', 'new-year-uuid'),
  ('school-uuid', '3AM A', '3AM', 'new-year-uuid');
```

### 3. Inscrire les élèves (manuellement ou via duplication)

```sql
-- Inscrire un élève dans une classe pour la nouvelle année
INSERT INTO class_enrollments (student_id, class_id, school_year_id)
VALUES ('student-uuid', 'new-class-uuid', 'new-year-uuid');
```

### 4. Activer la nouvelle année

```sql
UPDATE school_years
SET is_active = true
WHERE id = 'new-year-uuid';
-- Le trigger désactive automatiquement les autres années de l'école
```

## Fonction de duplication d'année

Une fonction `duplicate_school_year_with_progression` existe pour faciliter la transition :

```sql
SELECT duplicate_school_year_with_progression(
  'source-year-uuid',
  '2025-2026',
  '2025-09-01'::date,
  '2026-06-30'::date
);
```

Cette fonction :
- Crée la nouvelle année scolaire
- Duplique les classes avec progression de niveau
- Inscrit les élèves dans les classes du niveau supérieur
- Duplique les affectations enseignants
- Duplique les emplois du temps
- **NE RECRÉE AUCUN IDENTIFIANT utilisateur**

## Avantages du système

### ✅ Conservation des identifiants
- Un élève = un compte permanent
- Pas de recréation d'identifiants chaque année
- Relations parent-enfant conservées

### ✅ Historique complet
- Toutes les notes de toutes les années sont conservées
- Tous les bulletins sont accessibles
- Traçabilité complète du parcours scolaire

### ✅ Flexibilité
- Élève qui redouble : même ID, nouvelle inscription
- Élève qui change de section : même ID, nouvelle classe
- Élève sans classe : visible dans la liste, pas d'inscription pour l'année

### ✅ Simplicité
- Une seule source de vérité : `class_enrollments`
- Pas d'ambiguïté sur la classe d'un élève
- Requêtes claires et explicites

### ✅ Sécurité
- RLS (Row Level Security) sur toutes les tables
- Isolation par école (`school_id`)
- Permissions basées sur les rôles

## Migration depuis l'ancien système

Si l'ancien système utilisait `students.class_id` :

```sql
-- Créer les enrollments depuis class_id
INSERT INTO class_enrollments (student_id, class_id, school_year_id)
SELECT
  s.id as student_id,
  s.class_id,
  c.school_year_id
FROM students s
JOIN classes c ON s.class_id = c.id
WHERE s.class_id IS NOT NULL
ON CONFLICT (student_id, class_id, school_year_id) DO NOTHING;

-- Supprimer class_id de students
ALTER TABLE students DROP COLUMN class_id;
```

✅ **Cette migration a déjà été appliquée.**

## Résumé

- **Comptes permanents** : `users.id` ne change jamais
- **Année scolaire** : `school_years` avec `is_active`
- **Inscriptions** : `class_enrollments` lie élève + classe + année
- **Historique** : Toutes les tables académiques ont `school_year_id`
- **Pas de recréation** : Les élèves progressent, leurs IDs restent fixes

Le système est maintenant **propre, clair et prêt pour la production**.
