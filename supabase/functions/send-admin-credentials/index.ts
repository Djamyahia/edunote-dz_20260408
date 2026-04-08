import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface AdminCredentialsData {
  adminEmail: string;
  adminName: string;
  username: string;
  password: string;
  schoolName: string;
  schoolUrl?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const data: AdminCredentialsData = await req.json();

    console.log('Admin credentials email request received:', {
      adminEmail: data.adminEmail,
      schoolName: data.schoolName
    });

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
            .credentials-box { background: white; border: 2px solid #fed7aa; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #ea580c; }
            .credential-label { font-weight: bold; color: #9a3412; margin-top: 15px; }
            .credential-value { font-family: monospace; font-size: 18px; color: #0f172a; background: #fff7ed; padding: 12px; border-radius: 4px; margin-top: 5px; font-weight: bold; }
            .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
            .login-button { display: inline-block; background: #ea580c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: bold; }
            .footer { text-align: center; color: #64748b; font-size: 12px; margin-top: 30px; }
            .instructions { background: #e0f2fe; border-left: 4px solid #0284c7; padding: 15px; margin: 20px 0; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>EduNote</h1>
              <p>Plateforme de Gestion Scolaire</p>
            </div>
            <div class="content">
              <h2>Bienvenue ${data.adminName},</h2>

              <p>Félicitations! Votre compte administrateur pour <strong>${data.schoolName}</strong> a été créé avec succès sur la plateforme EduNote.</p>

              <div class="credentials-box">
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
                  <li>Accédez au tableau de bord administrateur</li>
                </ol>
              </div>

              <p style="text-align: center;">
                <a href="${data.schoolUrl || 'https://edunote.app'}/staff" class="login-button">
                  Se connecter maintenant
                </a>
              </p>

              <h3 style="color: #475569;">En tant qu'administrateur, vous pouvez:</h3>
              <ul style="color: #64748b;">
                <li>Gérer les années scolaires</li>
                <li>Créer et organiser les classes</li>
                <li>Ajouter des enseignants et du personnel</li>
                <li>Inscrire des élèves</li>
                <li>Gérer les emplois du temps</li>
                <li>Superviser les notes et bulletins</li>
                <li>Configurer les paramètres de l'école</li>
              </ul>

              <p>Si vous avez des questions ou besoin d'assistance, n'hésitez pas à nous contacter.</p>

              <p>Cordialement,<br>
              <strong>L'équipe EduNote</strong></p>

              <div class="footer">
                <p>Cet email a été envoyé automatiquement, merci de ne pas y répondre.</p>
                <p>© ${new Date().getFullYear()} EduNote - Plateforme de Gestion Scolaire</p>
              </div>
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
          to: [data.adminEmail],
          subject: `Bienvenue sur EduNote - Identifiants Administrateur pour ${data.schoolName}`,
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
          recipient: data.adminEmail,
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
        recipient: data.adminEmail,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error('Error in send-admin-credentials function:', error);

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
