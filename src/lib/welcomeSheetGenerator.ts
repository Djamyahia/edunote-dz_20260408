import jsPDF from 'jspdf';

interface WelcomeSheetData {
  schoolName: string;
  schoolLogo?: string;
  studentName: string;
  studentUsername: string;
  studentPassword: string;
  parentName: string;
  parentEmail: string;
  parentPassword: string;
  className?: string;
}

export async function generateWelcomeSheetPDF(data: WelcomeSheetData) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  let yPosition = margin;

  doc.setFillColor(30, 41, 59);
  doc.rect(0, 0, pageWidth, 50, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(28);
  doc.setFont('helvetica', 'bold');
  doc.text(data.schoolName, pageWidth / 2, 25, { align: 'center' });

  doc.setFontSize(14);
  doc.setFont('helvetica', 'normal');
  doc.text('Fiche de Bienvenue', pageWidth / 2, 38, { align: 'center' });

  yPosition = 65;
  doc.setTextColor(30, 41, 59);

  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('Bienvenue!', margin, yPosition);

  yPosition += 15;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(`Cet élève a été inscrit avec succès dans notre établissement.`, margin, yPosition);

  yPosition += 10;
  doc.text(`Veuillez conserver précieusement ce document contenant les identifiants de connexion.`, margin, yPosition);

  yPosition += 20;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, yPosition, pageWidth - 2 * margin, 75, 3, 3, 'F');

  yPosition += 10;
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(37, 99, 235);
  doc.text('Identifiants Élève', margin + 5, yPosition);

  yPosition += 12;
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.text('Nom complet:', margin + 5, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(data.studentName, margin + 45, yPosition);

  if (data.className) {
    yPosition += 8;
    doc.setFont('helvetica', 'bold');
    doc.text('Classe:', margin + 5, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(data.className, margin + 45, yPosition);
  }

  yPosition += 12;
  doc.setFont('helvetica', 'bold');
  doc.text('Identifiant:', margin + 5, yPosition);

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin + 5, yPosition + 2, pageWidth - 2 * margin - 10, 10, 2, 2, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text(data.studentUsername, margin + 8, yPosition + 9);

  yPosition += 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.text('Mot de passe temporaire:', margin + 5, yPosition);

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin + 5, yPosition + 2, pageWidth - 2 * margin - 10, 10, 2, 2, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(220, 38, 38);
  doc.text(data.studentPassword, margin + 8, yPosition + 9);

  yPosition += 25;
  doc.setFillColor(239, 246, 255);
  doc.roundedRect(margin, yPosition, pageWidth - 2 * margin, 75, 3, 3, 'F');

  yPosition += 10;
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(37, 99, 235);
  doc.text('Identifiants Parent', margin + 5, yPosition);

  yPosition += 12;
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.text('Nom du parent:', margin + 5, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(data.parentName, margin + 45, yPosition);

  yPosition += 12;
  doc.setFont('helvetica', 'bold');
  doc.text('Email:', margin + 5, yPosition);

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin + 5, yPosition + 2, pageWidth - 2 * margin - 10, 10, 2, 2, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text(data.parentEmail, margin + 8, yPosition + 9);

  yPosition += 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.text('Mot de passe temporaire:', margin + 5, yPosition);

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin + 5, yPosition + 2, pageWidth - 2 * margin - 10, 10, 2, 2, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(220, 38, 38);
  doc.text(data.parentPassword, margin + 8, yPosition + 9);

  yPosition += 25;
  doc.setFillColor(254, 243, 199);
  doc.roundedRect(margin, yPosition, pageWidth - 2 * margin, 30, 3, 3, 'F');

  yPosition += 8;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(146, 64, 14);
  doc.text('Important:', margin + 5, yPosition);

  yPosition += 6;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(120, 53, 15);
  const importantText = [
    'Lors de la première connexion, vous devrez obligatoirement changer',
    'votre mot de passe temporaire pour des raisons de sécurité.',
    'Conservez ce document en lieu sûr.'
  ];

  importantText.forEach(line => {
    doc.text(line, margin + 5, yPosition);
    yPosition += 5;
  });

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'italic');
  doc.text(
    `Document généré le ${new Date().toLocaleDateString('fr-FR')}`,
    pageWidth / 2,
    pageHeight - 10,
    { align: 'center' }
  );

  const filename = `Fiche-Bienvenue-${data.studentName.replace(/\s+/g, '-')}.pdf`;
  doc.save(filename);
}
