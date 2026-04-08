import jsPDF from 'jspdf';

export interface StudentCredentials {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
  schoolName: string;
}

export function generateCredentialsPDF(student: StudentCredentials) {
  const doc = new jsPDF();

  doc.setFontSize(20);
  doc.text('Identifiants de connexion', 105, 20, { align: 'center' });

  doc.setFontSize(14);
  doc.text(student.schoolName, 105, 35, { align: 'center' });

  doc.setLineWidth(0.5);
  doc.line(20, 45, 190, 45);

  doc.setFontSize(16);
  doc.text('Informations élève', 20, 60);

  doc.setFontSize(12);
  doc.text(`Nom: ${student.lastName}`, 30, 75);
  doc.text(`Prénom: ${student.firstName}`, 30, 85);

  doc.setFontSize(16);
  doc.text('Identifiants de connexion', 20, 105);

  doc.setFillColor(240, 240, 240);
  doc.rect(25, 115, 160, 40, 'F');

  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text(`Identifiant: ${student.username}`, 30, 130);
  doc.text(`Mot de passe: ${student.password}`, 30, 145);

  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  doc.text('⚠️ Conservez ces identifiants en lieu sûr', 30, 165);
  doc.text('Vous devrez changer votre mot de passe lors de la première connexion', 30, 173);

  doc.setFontSize(9);
  doc.setTextColor(128, 128, 128);
  doc.text(`Document généré le ${new Date().toLocaleDateString('fr-FR')}`, 105, 280, { align: 'center' });

  const fileName = `identifiants_${student.lastName}_${student.firstName}.pdf`;
  doc.save(fileName);
}

export function generateBulkCredentialsPDF(students: StudentCredentials[], schoolName: string) {
  const doc = new jsPDF();

  students.forEach((student, index) => {
    if (index > 0) {
      doc.addPage();
    }

    doc.setFontSize(20);
    doc.text('Identifiants de connexion', 105, 20, { align: 'center' });

    doc.setFontSize(14);
    doc.text(schoolName, 105, 35, { align: 'center' });

    doc.setLineWidth(0.5);
    doc.line(20, 45, 190, 45);

    doc.setFontSize(16);
    doc.text('Informations élève', 20, 60);

    doc.setFontSize(12);
    doc.text(`Nom: ${student.lastName}`, 30, 75);
    doc.text(`Prénom: ${student.firstName}`, 30, 85);

    doc.setFontSize(16);
    doc.text('Identifiants de connexion', 20, 105);

    doc.setFillColor(240, 240, 240);
    doc.rect(25, 115, 160, 40, 'F');

    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text(`Identifiant: ${student.username}`, 30, 130);
    doc.text(`Mot de passe: ${student.password}`, 30, 145);

    doc.setFont(undefined, 'normal');
    doc.setFontSize(10);
    doc.text('⚠️ Conservez ces identifiants en lieu sûr', 30, 165);
    doc.text('Vous devrez changer votre mot de passe lors de la première connexion', 30, 173);

    doc.setFontSize(9);
    doc.setTextColor(128, 128, 128);
    doc.text(`Document généré le ${new Date().toLocaleDateString('fr-FR')}`, 105, 280, { align: 'center' });
  });

  const fileName = `identifiants_eleves_${new Date().getTime()}.pdf`;
  doc.save(fileName);
}
