const fs = require('fs');
const path = require('path');

// Comprehensive mapping of French text to translation keys
const replacements = {
  'TeacherDashboard.tsx': [
    // Already done: title, welcome, stats
    ['Actions rapides', "t('teacher.quick_actions')"],
    ['Saisir une note', "t('teacher.enter_grade')"],
    ['Ajouter une nouvelle note', "t('teacher.add_new_grade')"],
    ['Prendre les présences', "t('teacher.take_attendance')"],
    ['Appel du jour', "t('teacher.daily_attendance')"],
    ['Créer un devoir', "t('teacher.create_assignment')"],
    ['Nouveau travail à rendre', "t('teacher.new_assignment')"],
    ['Mes classes', "t('dashboard.myClasses')"],
    ['élèves', "t('common.students')"],
    ['Voir détails', "t('common.view_details')"],
    ['Voir les élèves', "t('teacher.view_students')"],
    ['Retour aux classes', "t('teacher.back_to_classes')"],
    ['Ajouter note', "t('teacher.add_grade')"],
    ['Saisir des notes', "t('teacher.enter_grades_title')"],
    ['Nouvelle note', "t('teacher.new_grade')"],
    ['Aucune classe assignée', "t('teacher.no_classes_assigned')"],
    ['Ajouter des notes', "t('teacher.add_grades')"],
    ["Faire l'appel", "t('teacher.do_attendance')"],
    ['Gestion des devoirs', "t('teacher.assignments_management')"],
    ['Aucun devoir créé', "t('teacher.no_assignments_created')"],
    ['soumission\\(s\\)', "t('teacher.submissions')"],
    ['Ajouter une note', "t('teacher.add_grade_modal')"],
    ['Élève', "t('attendance.student')"],
    ['Sélectionner un élève', "t('teacher.select_student')"],
    ["Titre de l'évaluation", "t('teacher.grade_title')"],
    ['Note \\(\\/20\\)', "t('teacher.grade_out_of_20')"],
    ['Contrôle', "t('grades.test')"],
    ['Examen', "t('grades.exam')"],
    ['TP', "t('grades.practical')"],
    ['Trimestre', "t('dashboard.trimester')"],
    ['Classe:', "t('classes.class'):"],
    ['Présent', "t('attendance.present')"],
    ['Absent', "t('attendance.absent')"],
    ['Retard', "t('attendance.late')"],
    ['Titre', "t('common.title')"],
    ['Description', "t('common.description')"],
    ['Classes concernées', "t('teacher.concerned_classes')"],
    ['Date limite', "t('assignments.dueDate')"],
    ['Points', "t('teacher.points')"],
    ['Créer', "t('common.create')"],
    ['Chargement...', "t('common.loading')"],
  ],

  'ParentDashboard.tsx': [
    ['Suivez la scolarité de vos enfants', "t('parentDashboard.subtitle')"],
    ['Messages récents', "t('parentDashboard.recent_messages')"],
    ["Vue d'ensemble", "t('parentDashboard.overview')"],
    ['Dernières notes', "t('parentDashboard.latest_grades')"],
    ['Moyenne de classe', "t('parentDashboard.class_average')"],
    ['Note minimale', "t('parentDashboard.min_grade')"],
    ['Note maximale', "t('parentDashboard.max_grade')"],
    ['Appréciation générale', "t('reportCards.generalAppreciation')"],
    ['Détail par matière', "t('reportCards.subjectDetail')"],
    ['Rendu', "t('assignments.submitted')"],
    ['À rendre', "t('assignments.to_submit')"],
    ['Période', "t('reportCards.period')"],
    ['sur \\d+ élèves', "t('reportCards.out_of') + ' ' + reportCard.total_students + ' ' + t('reportCards.students')"],
  ],

  'Absences.tsx': [
    ['Horaire', "t('absences.schedule')"],
    ['Justification', "t('absences.justification')"],
    ['Motif', "t('absences.reason')"],
  ],

  'Students.tsx': [
    ['Destinataire', "t('students.messages.recipient')"],
    ['Objet', "t('students.messages.subject')"],
  ],

  'StudentDashboard.tsx': [
    ['Mon bulletin', "t('studentDashboard.my_report_card')"],
    ['Détail par matière', "t('studentDashboard.subject_detail')"],
  ]
};

// Function to apply replacements to a file
function applyReplacements(filePath, replacements) {
  const fullPath = path.join(__dirname, 'src/pages/dashboards', filePath);
  if (!fs.existsSync(fullPath)) {
    const altPath = path.join(__dirname, 'src/pages', filePath);
    if (!fs.existsSync(altPath)) {
      console.error(`File not found: ${filePath}`);
      return;
    }
    filePath = altPath;
  } else {
    filePath = fullPath;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  let changesMade = 0;

  replacements.forEach(([search, replace]) => {
    const regex = new RegExp(`["']${search}["']`, 'g');
    const newContent = content.replace(regex, `{${replace}}`);
    if (newContent !== content) {
      changesMade++;
      content = newContent;
    }
  });

  if (changesMade > 0) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✓ ${path.basename(filePath)}: ${changesMade} replacements made`);
  } else {
    console.log(`○ ${path.basename(filePath)}: No changes needed`);
  }
}

// Apply replacements to all files
Object.entries(replacements).forEach(([file, reps]) => {
  applyReplacements(file, reps);
});

console.log('\n✓ All replacements complete!');
