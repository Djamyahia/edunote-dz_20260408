#!/usr/bin/env python3
"""
Bulk translation replacement script for remaining files
"""

import re

# Define all replacements as (pattern, replacement) tuples
STUDENTS_REPLACEMENTS = [
    # Alerts
    (r"alert\('Veuillez remplir tous les champs'\)", "alert(t('students.alerts.fill_all_fields'))"),
    (r"'Nouveau message'", "t('messages.notifications.new_message_title')"),
    (r"alert\('Aucun parent trouvé pour cet élève'\)", "alert(t('students.messages.no_parent_found'))"),
    (r"alert\('Message envoyé avec succès'\)", "alert(t('students.messages.message_sent'))"),
    (r"alert\('Erreur lors de l\\'envoi du message'\)", "alert(t('students.alerts.error_sending_message'))"),

    # Page titles
    (r"'Créer un élève'", "t('students.create_student')"),
    (r"'Modifier un élève'", "t('students.edit_student')"),
    (r"'Remplissez les informations de l\\'élève'", "t('students.form.fill_student_info')"),

    # Form labels
    (r'"Prénom \*"', "t('users.first_name') + ' *'"),
    (r'"Nom \*"', "t('users.last_name') + ' *'"),
    (r'"Email \*"', "t('users.email') + ' *'"),
    (r'"Mot de passe \*"', "t('users.password') + ' *'"),
    (r'"Téléphone"', "t('users.phone')"),
    (r'"Date de naissance"', "t('users.date_of_birth')"),
    (r'"Genre"', "t('users.gender')"),
    (r'"Classe"', "t('students.form.class')"),
    (r'"Adresse"', "t('users.address')"),

    # Placeholders
    (r'placeholder="Prénom"', 'placeholder={t("users.first_name")}'),
    (r'placeholder="Nom"', 'placeholder={t("users.last_name")}'),
    (r'placeholder="email@example.com"', 'placeholder={t("students.form.email_placeholder")}'),
    (r'placeholder="Mot de passe"', 'placeholder={t("users.password")}'),
    (r'placeholder="0123456789"', 'placeholder={t("students.form.phone_placeholder")}'),
    (r'placeholder="Adresse complète"', 'placeholder={t("students.form.address_placeholder")}'),
    (r'placeholder="Objet du message"', 'placeholder={t("students.messages.subject_placeholder")}'),
    (r'placeholder="Votre message..."', 'placeholder={t("students.messages.message_placeholder")}'),

    # Select options
    (r'"Sélectionner une classe"', "t('students.form.select_class')"),
    (r'"Masculin"', "t('users.male')"),
    (r'"Féminin"', "t('users.female')"),

    # Buttons and actions
    (r'"Enregistrement\.\.\."', "t('common.saving')"),
    (r'"Enregistrer"', "t('common.save')"),
    (r'"Annuler"', "t('common.cancel')"),
    (r'"Retour"', "t('common.back')"),
    (r'"Modifier les informations"', "t('students.actions.edit_info')"),
    (r'"Envoyer votre premier message"', "t('messages.send_first_message')"),

    # Tabs
    (r'"Informations"', "t('students.tabs.info')"),
    (r'"Notes"', "t('students.tabs.grades')"),
    (r'"Absences"', "t('students.tabs.absences')"),
    (r'"Bulletins"', "t('students.tabs.bulletins')"),
    (r'"Messages"', "t('students.tabs.messages')"),

    # Status and info
    (r'"Sans classe"', "t('students.form.no_class')"),
    (r'"Non assigné"', "t('students.form.not_assigned')"),
    (r'"Nom complet"', "t('users.full_name')"),
    (r'"Chargement\.\.\."', "t('common.loading')"),
    (r'"Aucune note enregistrée"', "t('students.grades.no_grades')"),
    (r'"Aucune absence enregistrée"', "t('students.absences.no_absences')"),
    (r'"Aucun bulletin disponible"', "t('students.bulletins.no_bulletins')"),

    # Table headers
    (r'"Nom"', "t('common.name')"),
    (r'"Email"', "t('users.email')"),
    (r'"Actions"', "t('common.actions')"),
    (r'"Voir"', "t('common.view')"),
    (r'"Modifier"', "t('common.edit')"),

    # Messages section
    (r'"Destinataire"', "t('messages.form.recipient')"),
    (r'"Élève"', "t('users.student')"),
    (r'"Parent\(s\)"', "t('students.messages.recipient_parents')"),
    (r'"Objet"', "t('students.messages.subject')"),
    (r'"Message"', "t('students.messages.message')"),

    # Other
    (r'"Élèves"', "t('users.students')"),
    (r'"Gestion complète des élèves"', "t('students.subtitle')"),
    (r'"Modèle CSV"', "t('students.csv_template')"),
    (r'"Nouvel élève"', "t('students.new_student')"),
    (r'"Aucun élève inscrit"', "t('students.no_students')"),
    (r'"Trimestre"', "t('common.trimester')"),
    (r'"Coef\."', "t('students.grades.coefficient')"),
    (r'"/ 20"', "t('students.grades.out_of')"),
    (r'"Classement"', "t('students.bulletins.rank')"),
    (r'"Appréciation"', "t('students.bulletins.appreciation')"),
]

TEACHERS_REPLACEMENTS = [
    (r'"Enseignants"', "t('teachers.title')"),
    (r'"Gérer les enseignants et leurs assignations"', "t('teachers.subtitle')"),
    (r'"Nom"', "t('common.name')"),
    (r'"Email"', "t('users.email')"),
    (r'"Téléphone"', "t('users.phone')"),
    (r'"Actions"', "t('common.actions')"),
    (r'"Aucun enseignant"', "t('teachers.no_teachers')"),
    (r'"Ajouter une assignation"', "t('teachers.assignments.add')"),
    (r'"Sélectionner une matière"', "t('teachers.assignments.select_subject')"),
    (r'"Sélectionner une classe"', "t('teachers.assignments.select_class')"),
    (r'"Ajouter"', "t('common.add')"),
    (r'"Assignations actuelles"', "t('teachers.assignments.current')"),
    (r'"Aucune assignation"', "t('teachers.assignments.no_assignments')"),
    (r'"Code:"', "t('subjects.code') + ':'"),
    (r'"Fermer"', "t('common.close')"),
    (r'confirm\(\'Êtes-vous sûr de vouloir retirer cette assignation \?\'\)', "confirm(t('teachers.assignments.remove_confirm'))"),
    (r'"Erreur lors de l\\'ajout de l\\'assignation"', "t('teachers.alerts.error_adding_assignment')"),
]

CLASSES_REPLACEMENTS = [
    (r'"Classes"', "t('classes.title')"),
    (r'"Gérer les classes de l\\'établissement"', "t('classes.subtitle')"),
    (r'"Capacité"', "t('classes.capacity')"),
    (r'"Année scolaire"', "t('classes.academic_year')"),
    (r'"Professeur principal"', "t('classes.main_teacher')"),
    (r'"Élèves:"', "t('users.students') + ':'"),
    (r'"Année:"', "t('classes.year') + ':'"),
    (r'"Prof principal:"', "t('classes.main_teacher_short') + ':'"),
    (r'"Voir les élèves"', "t('classes.view_students')"),
    (r'"Aucune classe disponible"', "t('classes.no_classes')"),
    (r'"Les classes seront créées par l\\'administration"', "t('classes.classes_created_by_admin')"),
    (r'"Télécharger la liste"', "t('classes.download_list')"),
    (r'"Élèves inscrits"', "t('classes.students_enrolled')"),
    (r'"Nom"', "t('common.name')"),
    (r'"Email"', "t('users.email')"),
    (r'"Date de naissance"', "t('users.date_of_birth')"),
    (r'"Genre"', "t('users.gender')"),
    (r'"Masculin"', "t('users.male')"),
    (r'"Féminin"', "t('users.female')"),
    (r'"Aucun élève inscrit dans cette classe"', "t('classes.no_students_enrolled')"),
]

print("Replacement patterns defined.")
print(f"Students: {len(STUDENTS_REPLACEMENTS)} patterns")
print(f"Teachers: {len(TEACHERS_REPLACEMENTS)} patterns")
print(f"Classes: {len(CLASSES_REPLACEMENTS)} patterns")
