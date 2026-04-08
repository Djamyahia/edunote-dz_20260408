# EduNote DZ 🎓

Une solution complète de gestion scolaire pour les établissements algériens. Clone moderne et fonctionnel de Pronote adapté au système éducatif algérien.

## ✨ Fonctionnalités

### 🌐 Landing Page Professionnelle
- Page d'accueil moderne avec sections complètes
- Présentation des fonctionnalités et avantages
- Statistiques et témoignages
- Bilingue FR/AR avec RTL complet

### 👥 4 Types d'Utilisateurs

1. **Administrateur**
   - Gestion complète de l'établissement
   - Création d'utilisateurs (enseignants, élèves, parents)
   - Vue d'ensemble avec statistiques
   - Validation des justificatifs d'absence

2. **Enseignant**
   - Saisie des notes avec calculs automatiques
   - Prise d'appel (présences/absences)
   - Publication et correction de devoirs
   - Vue sur ses classes et emploi du temps

3. **Élève**
   - Consultation des notes et moyennes
   - Classement dans la classe
   - Historique des absences
   - Devoirs à rendre et corrigés

4. **Parent**
   - Suivi de tous ses enfants
   - Vue sur notes et absences
   - Justification des absences
   - Notifications en temps réel

### 🔐 Système d'Authentification
- Inscription complète pour créer un établissement
- Sélection d'établissement avant connexion
- Activation de compte obligatoire au premier login
- Sessions sécurisées et persistantes

### 🌍 Multilingue
- Interface complète en Français et Arabe
- Support RTL (Right-to-Left) pour l'arabe
- Changement de langue instantané
- Toutes les traductions incluses

### 🏫 Multi-établissements
- Isolation complète des données par école
- Chaque établissement gère ses utilisateurs
- Base de données partagée avec RLS (Row Level Security)

### 📊 Base de Données Complète
- 16 tables relationnelles
- Gestion des notes avec coefficients
- Système d'absences avec justificatifs
- Devoirs avec rendu et correction
- Emploi du temps
- Notifications

## 🚀 Démarrage Rapide

### Tester avec les Comptes Démo

1. Accédez à la page **Voir la démo**
2. Sélectionnez **Lycée El Idrissi**
3. Utilisez l'un de ces comptes :

| Rôle | Identifiant | Mot de passe |
|------|-------------|--------------|
| Admin | ADMIN001 | ADMIN001 |
| Enseignant | PROF001 | PROF001 |
| Élève | ELEVE001 | ELEVE001 |
| Parent | PARENT001 | PARENT001 |

### Créer Votre Établissement

1. Cliquez sur **S'inscrire**
2. Remplissez les informations de l'établissement
3. Créez votre compte administrateur
4. Connectez-vous et commencez à gérer votre école

## 📁 Structure du Projet

```
src/
├── components/           # Composants réutilisables
│   ├── Header.tsx       # En-tête avec navigation
│   ├── Sidebar.tsx      # Menu latéral
│   └── Layout.tsx       # Layout principal
├── contexts/            # Contextes React
│   └── AuthContext.tsx  # Gestion de l'authentification
├── lib/                 # Bibliothèques et configurations
│   ├── supabase.ts      # Client Supabase
│   └── i18n.ts          # Configuration i18next
├── pages/               # Pages de l'application
│   ├── Landing.tsx      # Page d'accueil
│   ├── Demo.tsx         # Page démo avec comptes test
│   ├── Register.tsx     # Inscription établissement
│   ├── SchoolSelection.tsx
│   ├── Login.tsx
│   ├── ActivateAccount.tsx
│   ├── Dashboard.tsx
│   └── dashboards/      # Dashboards par rôle
│       ├── AdminDashboard.tsx
│       ├── TeacherDashboard.tsx
│       ├── StudentDashboard.tsx
│       └── ParentDashboard.tsx
├── types/               # Types TypeScript
│   ├── database.ts      # Types base de données
│   └── index.ts         # Types généraux
└── App.tsx              # Routing principal
```

## 🛠️ Technologies Utilisées

- **Frontend**: React 18 + TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Routing**: React Router v7
- **Internationalisation**: i18next
- **Icons**: Lucide React
- **Charts**: Recharts
- **PDF**: jsPDF
- **Build**: Vite

## 🔒 Sécurité

- Row Level Security (RLS) activé sur toutes les tables
- Isolation complète des données par établissement
- Validation des données côté serveur
- Mots de passe hashés
- Sessions sécurisées

## 📊 Base de Données

### Tables Principales

- **schools** : Établissements scolaires
- **users** : Tous les utilisateurs (admin, teachers, students, parents)
- **classes** : Classes de l'établissement
- **subjects** : Matières
- **class_subjects** : Matières par classe avec coefficients
- **students** : Informations complémentaires élèves
- **parent_students** : Relations parent-enfant
- **grades** : Notes avec calculs automatiques
- **attendances** : Absences et présences
- **attendance_justifications** : Justificatifs
- **assignments** : Devoirs
- **assignment_submissions** : Rendus de devoirs
- **schedules** : Emploi du temps
- **notifications** : Notifications en temps réel

## 🎨 Design

- Design moderne et épuré
- Interface desktop-first optimisée pour 1920×1080
- Cards avec ombres et transitions fluides
- Palette de couleurs cohérente (bleu principal)
- Responsive pour mobile et tablette

## 📝 Données de Test

L'application inclut des données de test complètes :
- 3 établissements (Lycée El Idrissi, Collège Pasteur, École Ibn Khaldoun)
- 8 élèves dans 2 classes
- 3 enseignants (Maths, Physique, Français)
- 5 parents
- 7 matières avec coefficients
- Notes, absences, devoirs, emploi du temps

## 🚧 Fonctionnalités Futures

Les fonctionnalités suivantes peuvent être ajoutées facilement (architecture prête) :
- Pages complètes de gestion des notes
- Pages de gestion des absences et justificatifs
- Système de devoirs complet (publication, rendu, correction)
- Emploi du temps interactif
- Système de notifications complet
- Import en masse d'élèves avec génération de fiches PDF
- Génération de bulletins trimestriels
- Messagerie interne
- Module cantine
- Paiement en ligne

## 📄 Licence

© 2024 EduNote DZ. Tous droits réservés.

---

**Développé avec ❤️ pour les établissements scolaires algériens**
