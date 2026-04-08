#!/bin/bash

# Script to replace all hard-coded French text with t() calls

# TeacherDashboard.tsx
sed -i "s/Vue d'ensemble/\{t('teacher.nav.overview')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Mes Classes/\{t('dashboard.myClasses')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Saisir Notes/\{t('teacher.enter_grades')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Présences/\{t('teacher.attendance')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Devoirs/\{t('nav.assignments')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Actions rapides/\{t('teacher.quick_actions')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Saisir une note/\{t('teacher.enter_grade')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Ajouter une nouvelle note/\{t('teacher.add_new_grade')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Prendre les présences/\{t('teacher.take_attendance')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Appel du jour/\{t('teacher.daily_attendance')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Créer un devoir/\{t('teacher.create_assignment')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Nouveau travail à rendre/\{t('teacher.new_assignment')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/élèves/\{t('common.students')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Voir détails/\{t('common.view_details')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Voir les élèves/\{t('teacher.view_students')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Retour aux classes/\{t('teacher.back_to_classes')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Nom/\{t('common.last_name')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Prénom/\{t('common.first_name')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Actions/\{t('common.actions')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Ajouter note/\{t('teacher.add_grade')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Saisir des notes/\{t('teacher.enter_grades_title')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Nouvelle note/\{t('teacher.new_grade')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Aucune classe assignée/\{t('teacher.no_classes_assigned')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Ajouter des notes/\{t('teacher.add_grades')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Faire l'appel/\{t('teacher.do_attendance')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Gestion des devoirs/\{t('teacher.assignments_management')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Aucun devoir créé/\{t('teacher.no_assignments_created')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/À rendre:/\{t('teacher.due_on')\}:/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/soumission(s)/\{t('teacher.submissions')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Ajouter une note/\{t('teacher.add_grade_modal')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Élève/\{t('attendance.student')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Sélectionner un élève/\{t('teacher.select_student')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Titre de l'évaluation/\{t('teacher.grade_title')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Note (\\/20)/\{t('teacher.grade_out_of_20')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Coefficient/\{t('grades.coefficient')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Type/\{t('grades.type')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Contrôle/\{t('grades.test')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Examen/\{t('grades.exam')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/TP/\{t('grades.practical')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Date/\{t('common.date')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Trimestre/\{t('dashboard.trimester')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Annuler/\{t('common.cancel')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Enregistrer/\{t('common.save')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Classe:/\{t('classes.class')\}:/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Présent/\{t('attendance.present')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Absent/\{t('attendance.absent')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Retard/\{t('attendance.late')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Titre/\{t('common.title')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Description/\{t('common.description')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Classes concernées/\{t('teacher.concerned_classes')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Date limite/\{t('assignments.dueDate')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Points/\{t('teacher.points')\}/g" src/pages/dashboards/TeacherDashboard.tsx
sed -i "s/Créer/\{t('common.create')\}/g" src/pages/dashboards/TeacherDashboard.tsx

echo "TeacherDashboard.tsx replacements complete"

# ParentDashboard.tsx
sed -i "s/Suivez la scolarité de vos enfants/\{t('parentDashboard.subtitle')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Messages récents/\{t('parentDashboard.recent_messages')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Vue d'ensemble/\{t('parentDashboard.overview')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Notes/\{t('nav.grades')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Dernières notes/\{t('parentDashboard.latest_grades')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Bulletin/\{t('nav.reportCards')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Moyenne de classe/\{t('parentDashboard.class_average')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Note minimale/\{t('parentDashboard.min_grade')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Note maximale/\{t('parentDashboard.max_grade')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Appréciation générale/\{t('reportCards.generalAppreciation')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Détail par matière/\{t('reportCards.subjectDetail')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Rendu/\{t('assignments.submitted')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/À rendre/\{t('assignments.to_submit')\}/g" src/pages/dashboards/ParentDashboard.tsx
sed -i "s/Période/\{t('reportCards.period')\}/g" src/pages/dashboards/ParentDashboard.tsx

echo "ParentDashboard.tsx replacements complete"

# Absences.tsx
sed -i "s/Justifier/\{t('absences.actions.justify')\}/g" src/pages/Absences.tsx
sed -i "s/Horaire/\{t('absences.schedule')\}/g" src/pages/Absences.tsx
sed -i "s/Justification/\{t('absences.justification')\}/g" src/pages/Absences.tsx
sed -i "s/Non justifiée/\{t('absences.status.not_justified')\}/g" src/pages/Absences.tsx
sed -i "s/En attente/\{t('absences.status.pending')\}/g" src/pages/Absences.tsx
sed -i "s/Motif/\{t('absences.reason')\}/g" src/pages/Absences.tsx

echo "Absences.tsx replacements complete"

# Students.tsx
sed -i "s/Destinataire/\{t('students.messages.recipient')\}/g" src/pages/Students.tsx
sed -i "s/Objet/\{t('students.messages.subject')\}/g" src/pages/Students.tsx
sed -i "s/Message/\{t('students.messages.message')\}/g" src/pages/Students.tsx

echo "Students.tsx replacements complete"

# StudentDashboard.tsx
sed -i "s/Mon bulletin/\{t('studentDashboard.my_report_card')\}/g" src/pages/dashboards/StudentDashboard.tsx
sed -i "s/sur 20/\{t('reportCards.out_of', {max: 20})\}/g" src/pages/dashboards/StudentDashboard.tsx

echo "StudentDashboard.tsx replacements complete"

echo "All replacements complete!"
