import jsPDF from 'jspdf';
import 'jspdf-autotable';
import html2canvas from 'html2canvas';

interface SchoolSettings {
  bulletin_header: string;
  ministry_name: string;
  school_name_ar: string;
  school_address: string;
  school_phone: string;
  school_email: string;
  logo_url: string;
  bulletin_footer: string;
}

interface ExamDetail {
  exam_name: string;
  grade_value: number;
  coefficient: number;
  date: string;
  class_average?: number;
  min_grade?: number;
  max_grade?: number;
}

interface Subject {
  subject_name: string;
  exams?: ExamDetail[];
  average: number;
  coefficient?: number;
  class_average?: number;
  min_grade?: number;
  max_grade?: number;
  appreciation?: string;
}

interface BulletinData {
  student: { first_name: string; last_name: string };
  class: { name: string; level: string };
  period: string;
  academic_year: string;
  general_average: number;
  rank: number;
  total_students: number;
  class_average?: number;
  min_average?: number;
  max_average?: number;
  teacher_appreciation?: string;
  subjects: Subject[];
}

export async function generateBulletinPDF(
  bulletin: BulletinData,
  school: any,
  settings?: SchoolSettings | null
) {
  const schoolName = school?.name_ar || school?.name || '';
  const schoolAddress = school?.address || '';
  const schoolPhone = school?.phone || '';
  const schoolEmail = school?.email || '';

  const headerText = settings?.bulletin_header || 'الجمهورية الجزائرية الديمقراطية الشعبية';
  const ministryText = settings?.ministry_name || 'وزارة التربية الوطنية';

  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '210mm';
  container.style.padding = '40px';
  container.style.backgroundColor = '#ffffff';
  container.style.fontFamily = "'Amiri', 'Arial', sans-serif";
  container.style.color = '#000';
  container.dir = 'rtl';

  const style = document.createElement('style');
  style.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');

    .bulletin-header {
      display: flex;
      justify-content: space-between;
      align-items: start;
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 2px solid #ccc;
    }

    .bulletin-header-right {
      text-align: right;
      font-size: 12px;
      color: #282828;
    }

    .bulletin-header-center {
      text-align: center;
    }

    .bulletin-header-center h2 {
      font-size: 14px;
      font-weight: bold;
      margin-bottom: 5px;
    }

    .bulletin-header-center p {
      font-size: 12px;
      color: #3c3c3c;
    }

    .bulletin-title {
      text-align: center;
      font-size: 24px;
      font-weight: bold;
      margin: 20px 0;
    }

    .bulletin-student-info {
      text-align: right;
      margin-bottom: 20px;
      font-size: 14px;
    }

    .bulletin-student-info p {
      margin-bottom: 8px;
    }

    .bulletin-student-info .name {
      font-size: 16px;
      font-weight: bold;
    }

    .bulletin-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
      font-size: 13px;
    }

    .bulletin-table th, .bulletin-table td {
      border: 1px solid #ccc;
      padding: 10px 8px;
      text-align: center;
    }

    .bulletin-table th {
      background-color: #f2f2f2;
      font-weight: bold;
    }

    .bulletin-subject-name {
      text-align: right;
      font-weight: bold;
    }

    .bulletin-student-grade {
      font-weight: bold;
      font-size: 14px;
    }

    .bulletin-exam-details {
      font-size: 11px;
      color: #505050;
      text-align: right;
      padding: 5px 10px;
    }

    .bulletin-exam-details div {
      margin: 3px 0;
    }

    .bulletin-appreciation {
      font-size: 11px;
      font-style: italic;
      color: #505050;
      text-align: right;
      background: #fafafc;
      padding: 8px;
      margin-top: 5px;
      border-radius: 4px;
    }

    .bulletin-summary {
      background-color: #ffffff;
      padding: 15px;
      border: none;
      margin-bottom: 15px;
    }


    .bulletin-summary-row {
  text-align: right;
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 10px;
}



    .bulletin-stats {
      text-align: center;
      font-size: 12px;
      color: #3c3c3c;
      margin-bottom: 10px;
    }

    .bulletin-rank {
      text-align: right;
      font-size: 14px;
      font-weight: bold;
      margin-bottom: 15px;
    }

    .bulletin-teacher-appreciation {
      margin-top: 20px;
    }

    .bulletin-teacher-appreciation h3 {
      text-align: right;
      font-size: 14px;
      margin-bottom: 10px;
    }

    .bulletin-teacher-appreciation-text {
      background: #fafafc;
      border: 1px solid #dcdcdc;
      padding: 12px;
      font-size: 12px;
      color: #3c3c3c;
      border-radius: 4px;
      text-align: right;
    }

    .bulletin-footer {
      margin-top: 30px;
      padding-top: 15px;
      border-top: 2px solid #ccc;
      text-align: center;
    }

    .bulletin-footer-text {
      font-size: 11px;
      font-style: italic;
      color: #646464;
      margin-bottom: 10px;
    }

    .bulletin-footer-date {
      font-size: 10px;
      color: #787878;
    }
  `;
  document.head.appendChild(style);

  container.innerHTML = `
    <div class="bulletin-header">
      <div></div>
      <div class="bulletin-header-center">
        <h2>${schoolName}</h2>
        ${schoolAddress ? `<p>${schoolAddress}</p>` : ''}
        ${(schoolPhone || schoolEmail) ? `<p style="font-size: 11px; margin-top: 5px;">
          ${schoolPhone ? `الهاتف: ${schoolPhone}` : ''}
          ${schoolPhone && schoolEmail ? ' - ' : ''}
          ${schoolEmail ? `البريد: ${schoolEmail}` : ''}
        </p>` : ''}
      </div>
      <div class="bulletin-header-right">
        <div>${headerText}</div>
        <div>${ministryText}</div>
      </div>
    </div>

    <div class="bulletin-title">كشف النقاط</div>

    <div class="bulletin-student-info">
      <p class="name">الاسم واللقب: ${bulletin.student.last_name} ${bulletin.student.first_name}</p>
      <p>القسم: ${bulletin.class.name}</p>
      <p>السنة الدراسية: ${bulletin.period} - ${bulletin.academic_year}</p>
    </div>

    <table class="bulletin-table">
      <thead>
        <tr>
          <th style="width: 22%;">المادة</th>
          <th style="width: 10%;">نقطة التلميذ</th>
          <th style="width: 10%;">معدل القسم</th>
          <th style="width: 10%;">أعلى نقطة</th>
          <th style="width: 10%;">أدنى نقطة</th>
          <th style="width: 8%;">المعامل</th>
          <th style="width: 30%; text-align: right;">ملاحظة الأستاذ</th>
        </tr>
      </thead>
      <tbody>
        ${bulletin.subjects.map(subject => {
          const subjectAvg = (subject.average != null && !isNaN(subject.average)) ? Number(subject.average).toFixed(2) : '-';
          const subjectClassAvg = (subject.class_average != null && !isNaN(subject.class_average as number)) ? Number(subject.class_average).toFixed(2) : '-';
          const subjectMax = (subject.max_grade != null && !isNaN(subject.max_grade as number)) ? Number(subject.max_grade).toFixed(2) : '-';
          const subjectMin = (subject.min_grade != null && !isNaN(subject.min_grade as number)) ? Number(subject.min_grade).toFixed(2) : '-';
          const examDetails = subject.exams && subject.exams.length > 0
            ? subject.exams.map(exam => {
                const examVal = (exam.grade_value != null && !isNaN(exam.grade_value)) ? Number(exam.grade_value).toFixed(2) : '-';
                return `${exam.exam_name}: ${examVal}`;
              }).join(' | ')
            : '';
          return `
          <tr>
            <td style="text-align: right; font-weight: bold;">
              ${subject.subject_name}
              ${examDetails ? `<div style="font-size: 10px; font-weight: normal; color: #666; margin-top: 3px;">${examDetails}</div>` : ''}
            </td>
            <td style="font-weight: bold; font-size: 14px;">${subjectAvg}</td>
            <td>${subjectClassAvg}</td>
            <td>${subjectMax}</td>
            <td>${subjectMin}</td>
            <td>${subject.coefficient !== undefined && subject.coefficient !== null ? subject.coefficient : '-'}</td>
            <td style="text-align: right; font-size: 11px; font-style: italic; color: #505050;">${subject.appreciation && subject.appreciation.trim() !== '' ? subject.appreciation : ''}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>

    <div class="bulletin-summary">
      <div class="bulletin-summary-row">
        <div class="bulletin-summary-row">
  المعدل العام: <span style="font-size: 18px; color: #1a56db;">${(bulletin.general_average != null && !isNaN(bulletin.general_average)) ? Number(bulletin.general_average).toFixed(2) : '-'} / 20</span>
</div>
 

      ${bulletin.class_average != null ? `
        <div class="bulletin-stats">
          معدل القسم: ${Number(bulletin.class_average).toFixed(2)}
          ${bulletin.max_average != null ? ` | أعلى معدل: ${Number(bulletin.max_average).toFixed(2)}` : ''}
          ${bulletin.min_average != null ? ` | أدنى معدل: ${Number(bulletin.min_average).toFixed(2)}` : ''}
        </div>
      ` : ''}
    </div>

    <div class="bulletin-rank">الترتيب: ${bulletin.rank} / ${bulletin.total_students}</div>

    ${bulletin.teacher_appreciation ? `
      <div class="bulletin-teacher-appreciation">
        <h3>التقدير العام:</h3>
        <div class="bulletin-teacher-appreciation-text">${bulletin.teacher_appreciation}</div>
      </div>
    ` : ''}

    <div class="bulletin-footer">
      ${settings?.bulletin_footer ? `
        <div class="bulletin-footer-text">${settings.bulletin_footer}</div>
      ` : ''}
      <div class="bulletin-footer-date">
        تاريخ الإصدار: ${new Date().toLocaleDateString('ar-DZ')} - ${new Date().toLocaleTimeString('ar-DZ')}
      </div>
    </div>
  `;

  document.body.appendChild(container);

  try {
    await new Promise(resolve => setTimeout(resolve, 100));

    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      windowWidth: container.scrollWidth,
      windowHeight: container.scrollHeight
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight;

    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

    const fileName = `Bulletin_${bulletin.student.last_name}_${bulletin.period}_${bulletin.academic_year}.pdf`;
    pdf.save(fileName);

    document.body.removeChild(container);
    document.head.removeChild(style);
  } catch (error) {
    document.body.removeChild(container);
    document.head.removeChild(style);
    throw error;
  }
}
