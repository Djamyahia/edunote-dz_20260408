import jsPDF from 'jspdf';

interface Credentials {
  username: string;
  password: string;
  activation_code: string;
  role: string;
  first_name: string;
  last_name: string;
  relationship?: string;
}

interface StudentCredentials {
  student: Credentials;
  parents: Credentials[];
  class_name?: string;
}

export function generateCredentialsPDF(
  credentials: StudentCredentials[],
  schoolName: string
) {
  const doc = new jsPDF();
  let pageNumber = 1;

  credentials.forEach((studentCreds, index) => {
    if (index > 0) {
      doc.addPage();
      pageNumber++;
    }

    const margin = 20;
    let yPosition = margin;

    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(schoolName, doc.internal.pageSize.width / 2, yPosition, { align: 'center' });

    yPosition += 10;
    doc.setFontSize(14);
    doc.text('Identifiants de connexion', doc.internal.pageSize.width / 2, yPosition, { align: 'center' });

    yPosition += 15;
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    doc.line(margin, yPosition, doc.internal.pageSize.width - margin, yPosition);

    yPosition += 10;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`ÉLÈVE : ${studentCreds.student.first_name} ${studentCreds.student.last_name}`, margin, yPosition);

    if (studentCreds.class_name) {
      yPosition += 7;
      doc.setFont('helvetica', 'normal');
      doc.text(`Classe : ${studentCreds.class_name}`, margin, yPosition);
    }

    yPosition += 12;
    doc.setFillColor(240, 240, 240);
    doc.rect(margin, yPosition - 7, doc.internal.pageSize.width - 2 * margin, 30, 'F');

    doc.setFont('helvetica', 'bold');
    doc.text('Identifiant :', margin + 5, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(studentCreds.student.username, margin + 50, yPosition);

    yPosition += 7;
    doc.setFont('helvetica', 'bold');
    doc.text('Mot de passe :', margin + 5, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(studentCreds.student.password, margin + 50, yPosition);

    yPosition += 7;
    doc.setFont('helvetica', 'bold');
    doc.text("Code d'activation :", margin + 5, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(studentCreds.student.activation_code, margin + 50, yPosition);

    yPosition += 15;

    if (studentCreds.parents.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('PARENTS / TUTEURS', margin, yPosition);
      yPosition += 10;

      studentCreds.parents.forEach((parent, parentIndex) => {
        doc.setFont('helvetica', 'bold');
        doc.text(`${parent.relationship.toUpperCase()} : ${parent.first_name} ${parent.last_name}`, margin, yPosition);
        yPosition += 8;

        doc.setFillColor(245, 245, 245);
        doc.rect(margin, yPosition - 7, doc.internal.pageSize.width - 2 * margin, 30, 'F');

        doc.setFont('helvetica', 'bold');
        doc.text('Identifiant :', margin + 5, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(parent.username, margin + 50, yPosition);

        yPosition += 7;
        doc.setFont('helvetica', 'bold');
        doc.text('Mot de passe :', margin + 5, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(parent.password, margin + 50, yPosition);

        yPosition += 7;
        doc.setFont('helvetica', 'bold');
        doc.text("Code d'activation :", margin + 5, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(parent.activation_code, margin + 50, yPosition);

        yPosition += 12;
      });
    }

    yPosition += 10;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100, 100, 100);
    doc.text('IMPORTANT :', margin, yPosition);
    yPosition += 5;
    doc.text('- Conservez ces identifiants en lieu sûr', margin, yPosition);
    yPosition += 5;
    doc.text('- Lors de la première connexion, utilisez le code d\'activation', margin, yPosition);
    yPosition += 5;
    doc.text('- Vous pourrez changer votre mot de passe après la première connexion', margin, yPosition);

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(8);
    doc.text(`Page ${pageNumber}`, doc.internal.pageSize.width / 2, doc.internal.pageSize.height - 10, { align: 'center' });
  });

  return doc;
}

export function downloadCredentialsPDF(
  credentials: StudentCredentials[],
  schoolName: string,
  filename: string = 'identifiants.pdf'
) {
  const doc = generateCredentialsPDF(credentials, schoolName);
  doc.save(filename);
}
