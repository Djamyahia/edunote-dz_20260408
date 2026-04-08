
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface TeacherCredentialsData {
  teacherEmail: string;
  teacherName: string;
  username: string;
  password: string;
  schoolName: string;
  schoolNameAr?: string;
  schoolUrl?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  // ✅ Vérification de sécurité — s'assurer qu'un token Authorization est présent
  const authHeader = req.headers.get('authorization');
  if (!authHeader) {
    return new Response(
      JSON.stringify({ success: false, error: 'Unauthorized' }),
      {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  try {
    const data: TeacherCredentialsData = await req.json();

    console.log('Teacher credentials email request received:', {
      teacherEmail: data.teacherEmail,
      schoolName: data.schoolName
    });

    const schoolNameAr = data.schoolNameAr || data.schoolName;

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #ea580c 0%, #c2410c 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px; }
            .credentials-box { background: white; border: 2px solid #fed7aa; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .credential-label { font-weight: bold; color: #9a3412; margin-top: 15px; }
            .credential-value { font-family: monospace; font-size: 18px; color: #0f172a; background: #fff7ed; padding: 12px; border-radius: 4px; margin-top: 5px; font-weight: bold; }
            .creds-fr { border-left: 4px solid #ea580c; }
            .creds-ar { border-right: 4px solid #ea580c; border-left: none; }
            .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
            .warning-ar { background: #fef3c7; border-right: 4px solid #f59e0b; border-left: none; padding: 15px; margin: 20px 0; border-radius: 4px; }
            .login-button { display: inline-block; background: #ea580c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: bold; }
            .footer { text-align: center; color: #64748b; font-size: 12px; margin-top: 30px; }
            .instructions { background: #e0f2fe; border-left: 4px solid #0284c7; padding: 15px; margin: 20px 0; border-radius: 4px; }
            .instructions-ar { background: #e0f2fe; border-right: 4px solid #0284c7; border-left: none; padding: 15px; margin: 20px 0; border-radius: 4px; }
            .divider { border: none; border-top: 3px dashed #cbd5e1; margin: 40px 0; }
            .ar-section { direction: rtl; text-align: right; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; }
          </style>
        </head>
        <body>
          <div class="container">

            <!-- ==================== FRANÇAIS ==================== -->
            <div class="header">
              <h1>EduNote</h1>
              <p>Plateforme de Gestion Scolaire</p>
            </div>
            <div class="content">
              <h2>Bienvenue ${data.teacherName},</h2>

              <p>Félicitations! Votre compte enseignant pour <strong>${data.schoolName}</strong> a été créé avec succès sur la plateforme EduNote.</p>

              <div class="credentials-box creds-fr">
                <h3 style="color: #ea580c; margin-top: 0;">Vos Identifiants de Connexion</h3>
                <div>
                  <div class="credential-label">Nom d'utilisateur:</div>
                  <div class="credential-value">${data.username}</div>
                </div>
                <div>
                  <div class="credential-label">Mot de passe temporaire:</div>
                  <div class="credential-value">${data.password}</div>
                </div>
              </div>

              <div class="warning">
                <strong>⚠️ Important:</strong> Lors de votre première connexion, vous devrez obligatoirement changer ce mot de passe temporaire pour des raisons de sécurité.
              </div>

              <div class="instructions">
                <h3 style="color: #0284c7; margin-top: 0;">Comment se connecter:</h3>
                <ol style="margin: 10px 0; padding-left: 20px;">
                  <li>Rendez-vous sur le portail de connexion staff</li>
                  <li>Entrez votre nom d'utilisateur et mot de passe</li>
                  <li>Vous serez invité à changer votre mot de passe</li>
                  <li>Accédez à votre espace enseignant</li>
                </ol>
              </div>

              <p style="text-align: center;">
                <a href="${data.schoolUrl || 'https://edunote.app'}/staff" class="login-button">
                  Se connecter maintenant
                </a>
              </p>

              <h3 style="color: #475569;">En tant qu'enseignant, vous pouvez:</h3>
              <ul style="color: #64748b;">
                <li>Consulter vos classes et emplois du temps</li>
                <li>Gérer les absences et retards</li>
                <li>Saisir les notes et appréciations</li>
                <li>Créer des devoirs et suivre leur complétion</li>
                <li>Communiquer avec les parents</li>
                <li>Générer des bulletins scolaires</li>
              </ul>

              <p>Si vous avez des questions ou besoin d'assistance, n'hésitez pas à nous contacter.</p>

              <p>Cordialement,<br>
              <strong>L'équipe EduNote</strong></p>
            </div>

            <!-- ==================== SÉPARATEUR ==================== -->
            <hr class="divider" />

            <!-- ==================== العربية ==================== -->
            <div class="header">
              <h1>EduNote</h1>
              <p>منصة التسيير المدرسي</p>
            </div>
            <div class="content ar-section">
              <h2>مرحباً ${data.teacherName}،</h2>

              <p>تهانينا! تم إنشاء حسابكم كأستاذ(ة) في <strong>${schoolNameAr}</strong> بنجاح على منصة EduNote.</p>

              <div class="credentials-box creds-ar">
                <h3 style="color: #ea580c; margin-top: 0;">بيانات الدخول الخاصة بكم</h3>
                <div>
                  <div class="credential-label">اسم المستخدم:</div>
                  <div class="credential-value" style="direction: ltr; text-align: left;">${data.username}</div>
                </div>
                <div>
                  <div class="credential-label">كلمة المرور المؤقتة:</div>
                  <div class="credential-value" style="direction: ltr; text-align: left;">${data.password}</div>
                </div>
              </div>

              <div class="warning-ar">
                <strong>⚠️ هام:</strong> عند أول تسجيل دخول، يجب عليكم تغيير كلمة المرور المؤقتة لأسباب أمنية.
              </div>

              <div class="instructions-ar">
                <h3 style="color: #0284c7; margin-top: 0;">كيفية تسجيل الدخول:</h3>
                <ol style="margin: 10px 0; padding-right: 20px; padding-left: 0;">
                  <li>توجهوا إلى بوابة تسجيل دخول الموظفين</li>
                  <li>أدخلوا اسم المستخدم وكلمة المرور</li>
                  <li>سيُطلب منكم تغيير كلمة المرور</li>
                  <li>ادخلوا إلى فضاء الأستاذ الخاص بكم</li>
                </ol>
              </div>

              <p style="text-align: center;">
                <a href="${data.schoolUrl || 'https://edunote.app'}/staff" class="login-button">
                  تسجيل الدخول الآن
                </a>
              </p>

              <h3 style="color: #475569;">بصفتكم أستاذ(ة)، يمكنكم:</h3>
              <ul style="color: #64748b;">
                <li>الاطلاع على أقسامكم وجداول التوقيت</li>
                <li>تسيير الغيابات والتأخرات</li>
                <li>إدخال العلامات والملاحظات</li>
                <li>إنشاء الواجبات ومتابعة إنجازها</li>
                <li>التواصل مع أولياء الأمور</li>
                <li>إنشاء كشوف النقاط</li>
              </ul>

              <p>في حال واجهتم أي أسئلة أو احتجتم إلى مساعدة، لا تترددوا في الاتصال بنا.</p>

              <p>مع أطيب التحيات،<br>
              <strong>فريق EduNote</strong></p>
            </div>

            <!-- ==================== FOOTER ==================== -->
            <div class="footer">
              <p>Cet email a été envoyé automatiquement, merci de ne pas y répondre.</p>
              <p>هذا البريد الإلكتروني تم إرساله تلقائياً، يرجى عدم الرد عليه.</p>
              <p>© ${new Date().getFullYear()} EduNote - Plateforme de Gestion Scolaire / منصة التسيير المدرسي</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');

    if (RESEND_API_KEY) {
      const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'EduNote <noreply@contact.edunote-dz.com>',
          to: [data.teacherEmail],
          subject: `Bienvenue sur EduNote - مرحباً بكم في EduNote - ${data.schoolName}`,
          html: emailHtml,
        }),
      });

      if (!resendResponse.ok) {
        const errorText = await resendResponse.text();
        console.error('Resend API error:', errorText);
        return new Response(
          JSON.stringify({
            success: false,
            error: `Email service error: ${resendResponse.status}`,
          }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const resendResult = await resendResponse.json();
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Email sent successfully',
          recipient: data.teacherEmail,
          emailId: resendResult.id,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    console.log('RESEND_API_KEY not configured - email not sent');

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Email skipped - no email service configured',
        recipient: data.teacherEmail,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error('Error in send-teacher-credentials function:', error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});

