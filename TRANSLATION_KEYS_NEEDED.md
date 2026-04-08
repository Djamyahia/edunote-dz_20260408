# Translation Keys for i18n.ts

This document lists ALL translation keys that need to be added to the i18n.ts file for the translated pages.

## Common Keys (common.*)

```typescript
common: {
  loading: "Chargement...",
  save: "Enregistrer",
  saving: "Enregistrement...",
  cancel: "Annuler",
  delete: "Supprimer",
  edit: "Modifier",
  add: "Ajouter",
  create: "Créer",
  search: "Rechercher",
  filter: "Filtrer",
  export: "Exporter",
  view: "Voir",
  send: "Envoyer",
  sending: "Envoi...",
  back: "Retour",
  close: "Fermer",
  actions: "Actions",
  status: "Statut",
  date: "Date",
  alerts: {
    fill_required_fields: "Veuillez remplir tous les champs obligatoires",
    error_saving: "Erreur lors de l'enregistrement",
    success: "Opération réussie",
  }
}
```

## User Keys (users.*)

```typescript
users: {
  first_name: "Prénom",
  last_name: "Nom",
  full_name: "Nom complet",
  email: "Email",
  phone: "Téléphone",
  address: "Adresse",
  password: "Mot de passe",
  role: "Rôle",
  student: "Élève",
  students: "Élèves",
  teacher: "Enseignant",
  teachers: "Enseignants",
  parent: "Parent",
  parents: "Parents",
  admin: "Administrateur",
  roles: {
    admin: "Administration",
    teacher: "Professeur",
    teacher_of: "Professeur de {{subject}}",
    parent: "Parent",
    student: "Élève",
  },
  gender: "Genre",
  male: "Masculin",
  female: "Féminin",
  date_of_birth: "Date de naissance",
}
```

## Messages Keys (messages.*)

```typescript
messages: {
  title: "Messages",
  subtitle: "Vos messages et conversations",
  new_message: "Nouveau message",
  from: "De",
  to: "À",
  regarding: "Concernant",
  replies: "Réponses",
  reply: "Répondre",
  no_messages: "Aucun message",
  send_first_message: "Envoyer votre premier message",
  form: {
    recipient: "Destinataire",
    search_user: "Rechercher un utilisateur...",
    select_recipient: "Sélectionner un destinataire",
    regarding_student: "Concernant un élève (optionnel)",
    no_student: "Aucun élève",
    subject: "Sujet",
    message: "Message",
    your_reply: "Votre réponse...",
  },
  alerts: {
    enter_reply: "Veuillez saisir une réponse",
    error_sending_reply: "Erreur lors de l'envoi de la réponse",
    error_sending_message: "Erreur lors de l'envoi du message",
  },
  notifications: {
    new_reply_title: "Nouvelle réponse",
    new_reply_message: "{{name}} a répondu à votre message",
    new_message_title: "Nouveau message",
    new_message_sent: "{{name}} vous a envoyé un message",
  }
}
```

## Absences Keys (absences.*)

```typescript
absences: {
  title: "Absences",
  subtitle: "Historique des absences et retards",
  schedule: "Horaire",
  justification: "Justification",
  reason: "Raison",
  no_absences: "Aucune absence enregistrée",
  status: {
    justified: "Justifiée",
    not_justified: "Non justifiée",
    pending: "En attente",
    rejected: "Rejetée",
  },
  actions: {
    justify: "Justifier",
    approve: "Approuver",
    reject: "Rejeter",
  },
  form: {
    reason_placeholder: "Raison de l'absence...",
  },
  alerts: {
    enter_justification_reason: "Veuillez saisir une raison pour la justification",
    error_justifying: "Erreur lors de la justification",
    error_approving: "Erreur lors de l'approbation",
    error_rejecting: "Erreur lors du rejet",
  }
}
```

## Attendance Keys (attendance.*)

```typescript
attendance: {
  status: {
    present: "Présent",
    absent: "Absent",
    late: "Retard",
    excused: "Excusé",
  }
}
```

## Students Keys (students.*)

```typescript
students: {
  title: "Élèves",
  subtitle: "Gestion complète des élèves",
  new_student: "Nouvel élève",
  create_student: "Créer un élève",
  edit_student: "Modifier un élève",
  student_details: "Détails de l'élève",
  no_students: "Aucun élève inscrit",
  enrolled_students: "Élèves inscrits",
  csv_template: "Modèle CSV",
  tabs: {
    info: "Informations",
    grades: "Notes",
    absences: "Absences",
    bulletins: "Bulletins",
    messages: "Messages",
  },
  form: {
    first_name: "Prénom",
    last_name: "Nom",
    email: "Email",
    password: "Mot de passe",
    phone: "Téléphone",
    date_of_birth: "Date de naissance",
    gender: "Genre",
    class: "Classe",
    address: "Adresse",
    select_class: "Sélectionner une classe",
    no_class: "Sans classe",
    not_assigned: "Non assigné",
    first_name_placeholder: "Prénom",
    last_name_placeholder: "Nom",
    email_placeholder: "email@example.com",
    password_placeholder: "Mot de passe",
    phone_placeholder: "0123456789",
    address_placeholder: "Adresse complète",
  },
  messages: {
    recipient: "Destinataire",
    recipient_student: "Élève",
    recipient_parents: "Parent(s)",
    subject: "Objet",
    subject_placeholder: "Objet du message",
    message: "Message",
    message_placeholder: "Votre message...",
    no_parent_found: "Aucun parent trouvé pour cet élève",
    message_sent: "Message envoyé avec succès",
  },
  grades: {
    no_grades: "Aucune note enregistrée",
    exam: "Examen",
    coefficient: "Coef.",
    trimester: "Trimestre",
    out_of: "/ 20",
  },
  absences: {
    no_absences: "Aucune absence enregistrée",
  },
  bulletins: {
    no_bulletins: "Aucun bulletin disponible",
    trimester: "Trimestre",
    average: "Moyenne générale",
    rank: "Classement",
    appreciation: "Appréciation",
  },
  alerts: {
    password_required: "Le mot de passe est obligatoire pour un nouvel élève",
    created_success: "Élève créé avec succès",
    updated_success: "Élève modifié avec succès",
    fill_all_fields: "Veuillez remplir tous les champs",
    error_sending_message: "Erreur lors de l'envoi du message",
  },
  info: {
    complete_address: "Adresse complète",
  }
}
```

## Teachers Keys (teachers.*)

```typescript
teachers: {
  title: "Enseignants",
  subtitle: "Gérer les enseignants et leurs assignations",
  no_teachers: "Aucun enseignant",
  assignments: {
    add: "Ajouter une assignation",
    current: "Assignations actuelles",
    no_assignments: "Aucune assignation",
    select_subject: "Sélectionner une matière",
    select_class: "Sélectionner une classe",
    remove_confirm: "Êtes-vous sûr de vouloir retirer cette assignation ?",
  },
  form: {
    name: "Nom",
    email: "Email",
    phone: "Téléphone",
  },
  alerts: {
    error_adding_assignment: "Erreur lors de l'ajout de l'assignation",
  }
}
```

## Classes Keys (classes.*)

```typescript
classes: {
  title: "Classes",
  subtitle: "Gérer les classes de l'établissement",
  class: "Classe",
  no_classes: "Aucune classe disponible",
  classes_created_by_admin: "Les classes seront créées par l'administration",
  view_students: "Voir les élèves",
  download_list: "Télécharger la liste",
  capacity: "Capacité",
  academic_year: "Année scolaire",
  main_teacher: "Professeur principal",
  level: "Niveau",
  name: "Nom",
  students_enrolled: "Élèves inscrits",
  no_students_enrolled: "Aucun élève inscrit dans cette classe",
}
```

## Subjects Keys (subjects.*)

```typescript
subjects: {
  subject: "Matière",
  subjects: "Matières",
  name: "Nom",
  code: "Code",
}
```

## Grades Keys (grades.*)

```typescript
grades: {
  grade: "Note",
  grades: "Notes",
  exam_name: "Nom de l'examen",
  coefficient: "Coefficient",
  out_of_20: "/ 20",
}
```

## CSV Template Keys

```typescript
csv: {
  headers: {
    first_name: "Prénom",
    last_name: "Nom",
    email: "Email",
    phone: "Téléphone",
    address: "Adresse",
    date_of_birth: "Date de naissance (YYYY-MM-DD)",
    gender: "Genre (M/F)",
  }
}
```

## Additional Context Keys

```typescript
context: {
  loading: "Chargement...",
  no_data: "Aucune donnée disponible",
  error: "Une erreur est survenue",
}
```

## Complete Example for i18n.ts

```typescript
export const translations = {
  fr: {
    common: { /* ... */ },
    users: { /* ... */ },
    messages: { /* ... */ },
    absences: { /* ... */ },
    attendance: { /* ... */ },
    students: { /* ... */ },
    teachers: { /* ... */ },
    classes: { /* ... */ },
    subjects: { /* ... */ },
    grades: { /* ... */ },
    csv: { /* ... */ },
    context: { /* ... */ },
  }
};
```

## Notes

1. All keys follow the pattern: `category.subcategory.key`
2. Dynamic values use interpolation: `{{variable}}`
3. Pluralization can be added using i18next plural rules
4. Some keys may need adjustments based on context
5. Date formats should be handled by date-fns with locale support
