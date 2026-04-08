
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface WelcomeEmailData {
  parentEmail: string;
  parentName: string;
  parentUsername?: string;
  parentPassword?: string;
  studentName: string;
  studentUsername: string;
  studentPassword: string;
  schoolName: string;
  schoolNameAr?: string;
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
    const data: WelcomeEmailData = await req.json();

    console.log('Welcome email request received:', {
      parentEmail: data.parentEmail,
      studentName: data.studentName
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
            .header { background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px; }
            .credentials-box { background: white; border: 2px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .credential-label { font-weight: bold; color: #475569; }
            .credential-value { font-family: monospace; font-size: 16px; color: #0f172a; background: #f1f5f9; padding: 8px; border-radius: 4px; margin-top: 5px; }
            .student-creds { border-left: 4px solid #3b82f6; }
            .parent-creds { border-left: 4px solid #8b5cf6; }
            .student-creds-ar { border-right: 4px solid #3b82f6; border-left: none; }
            .parent-creds-ar { border-right: 4px solid #8b5cf6; border-left: none; }
            .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
            .warning-ar { background: #fef3c7; border-right: 4px solid #f59e0b; border-left: none; padding: 15px; margin: 20px 0; border-radius: 4px; }
            .footer { text-align: center; color: #64748b; font-size: 12px; margin-top: 30px; }
            .divider { border: none; border-top: 3px dashed #cbd5e1; margin: 40px 0; }
            .ar-section { direction: rtl; text-align: right; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; }
          </style>
        </head>
        <body>
          <div class="container">

            <!-- ==================== FRANÇAIS ==================== -->
            <div class="header">
              <h1>${data.schoolName}</h1>
              <p>Bienvenue dans notre établissement</p>
            </div>
            <div class="content">
              <h2>Bonjour ${data.parentName},</h2>
              <p>Nous avons le plaisir de vous informer que <strong>${data.studentName}</strong> a été inscrit(e) avec succès dans notre établissement.</p>

              <p>Vous trouverez ci-dessous les identifiants de connexion pour accéder à la plateforme EduNote:</p>

              <div class="credentials-box student-creds">
                <h3 style="color: #3b82f6; margin-top: 0;">Identifiants Élève</h3>
                <div>
                  <div class="credential-label">Identifiant:</div>
                  <div class="credential-value">${data.studentUsername}</div>
                </div>
                <div style="margin-top: 15px;">
                  <div class="credential-label">Mot de passe temporaire:</div>
                  <div class="credential-value">${data.studentPassword}</div>
                </div>
              </div>

              ${data.parentUsername ? `
              <div class="credentials-box parent-creds">
                <h3 style="color: #8b5cf6; margin-top: 0;">Vos Identifiants Parent (Nouveau compte créé)</h3>
                <div>
                  <div class="credential-label">Identifiant:</div>
                  <div class="credential-value">${data.parentUsername}</div>
                </div>
                <div style="margin-top: 15px;">
                  <div class="credential-label">Mot de passe temporaire:</div>
                  <div class="credential-value">${data.parentPassword}</div>
                </div>
              </div>
              ` : `
              <div class="credentials-box parent-creds">
                <h3 style="color: #8b5cf6; margin-top: 0;">Vos Identifiants Parent</h3>
                <p>Vous possédez déjà un compte. Utilisez vos identifiants habituels pour vous connecter.</p>
              </div>
              `}

              <div class="warning">
                <strong>⚠️ Important:</strong> Lors de votre première connexion, vous devrez obligatoirement changer votre mot de passe temporaire pour des raisons de sécurité.
              </div>

              <p>Pour vous connecter, rendez-vous sur la plateforme EduNote avec l'un des navigateurs suivants: Chrome, Firefox, Safari ou Edge.</p>

              <p>Si vous rencontrez des difficultés, n'hésitez pas à contacter l'administration de l'établissement.</p>

              <p>Cordialement,<br>
              <strong>L'équipe de ${data.schoolName}</strong></p>
            </div>

            <!-- ==================== SÉPARATEUR ==================== -->
            <hr class="divider" />

            <!-- ==================== العربية ==================== -->
            <div class="header">
              <h1>${schoolNameAr}</h1>
              <p>مرحباً بكم في مؤسستنا</p>
            </div>
            <div class="content ar-section">
              <h2>مرحباً ${data.parentName}،</h2>
              <p>يسرّنا إعلامكم بأنّ <strong>${data.studentName}</strong> قد تمّ تسجيله(ها) بنجاح في مؤسستنا.</p>

              <p>ستجدون أدناه بيانات الدخول للوصول إلى منصة EduNote:</p>

              <div class="credentials-box student-creds-ar">
                <h3 style="color: #3b82f6; margin-top: 0;">بيانات دخول التلميذ(ة)</h3>
                <div>
                  <div class="credential-label">اسم المستخدم:</div>
                  <div class="credential-value" style="direction: ltr; text-align: left;">${data.studentUsername}</div>
                </div>
                <div style="margin-top: 15px;">
                  <div class="credential-label">كلمة المرور المؤقتة:</div>
                  <div class="credential-value" style="direction: ltr; text-align: left;">${data.studentPassword}</div>
                </div>
              </div>

              ${data.parentUsername ? `
              <div class="credentials-box parent-creds-ar">
                <h3 style="color: #8b5cf6; margin-top: 0;">بيانات دخول وليّ الأمر (حساب جديد)</h3>
                <div>
                  <div class="credential-label">اسم المستخدم:</div>
                  <div class="credential-value" style="direction: ltr; text-align: left;">${data.parentUsername}</div>
                </div>
                <div style="margin-top: 15px;">
                  <div class="credential-label">كلمة المرور المؤقتة:</div>
                  <div class="credential-value" style="direction: ltr; text-align: left;">${data.parentPassword}</div>
                </div>
              </div>
              ` : `
              <div class="credentials-box parent-creds-ar">
                <h3 style="color: #8b5cf6; margin-top: 0;">بيانات دخول وليّ الأمر</h3>
                <p>لديكم حساب بالفعل. استخدموا بيانات الدخول المعتادة للاتصال.</p>
              </div>
              `}

              <div class="warning-ar">
                <strong>⚠️ هام:</strong> عند أول تسجيل دخول، يجب عليكم تغيير كلمة المرور المؤقتة لأسباب أمنية.
              </div>

              <p>للاتصال بالمنصة، استخدموا أحد المتصفحات التالية: Chrome أو Firefox أو Safari أو Edge.</p>

              <p>في حال واجهتم أي صعوبات، لا تترددوا في الاتصال بإدارة المؤسسة.</p>

              <p>مع أطيب التحيات،<br>
              <strong>فريق ${schoolNameAr}</strong></p>
            </div>

            <!-- ==================== FOOTER ==================== -->
            <div class="footer">
              <p>Cet email a été envoyé automatiquement, merci de ne pas y répondre.</p>
              <p>هذا البريد الإلكتروني تم إرساله تلقائياً، يرجى عدم الرد عليه.</p>
              <p>© ${new Date().getFullYear()} ${data.schoolName} - Tous droits réservés / جميع الحقوق محفوظة</p>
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
          from: `${data.schoolName} <noreply@contact.edunote-dz.com>`,
          to: [data.parentEmail],
          subject: `Bienvenue sur EduNote - مرحباً بكم في EduNote - ${data.studentName}`,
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
          recipient: data.parentEmail,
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
        recipient: data.parentEmail,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error('Error in send-welcome-email function:', error);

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

