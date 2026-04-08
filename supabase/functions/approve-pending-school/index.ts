
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function getStandardSchoolYear(): { name: string; start_date: string; end_date: string } {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  let startYear: number;
  if (month >= 8) {
    startYear = year;
  } else {
    startYear = year - 1;
  }
  const endYear = startYear + 1;
  return {
    name: `${startYear}-${endYear}`,
    start_date: `${startYear}-09-01`,
    end_date: `${endYear}-07-31`,
  };
}

async function sendAdminWelcomeEmail(
  supabaseUrl: string,
  anonKey: string,
  adminEmail: string,
  adminName: string,
  username: string,
  password: string,
  schoolName: string,
  schoolNameAr?: string
): Promise<void> {
  try {
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    if (!RESEND_API_KEY) {
      console.log('RESEND_API_KEY not configured - skipping email');
      return;
    }

    const schoolAr = schoolNameAr || schoolName;

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #1e40af 0%, #1e3a8a 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px; }
            .credentials-box { background: white; border: 2px solid #bfdbfe; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .credential-label { font-weight: bold; color: #1e40af; margin-top: 15px; }
            .credential-value { font-family: monospace; font-size: 18px; color: #0f172a; background: #eff6ff; padding: 12px; border-radius: 4px; margin-top: 5px; font-weight: bold; }
            .creds-fr { border-left: 4px solid #2563eb; }
            .creds-ar { border-right: 4px solid #2563eb; border-left: none; }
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
              <h1>EduNote</h1>
              <p>Votre école est maintenant active</p>
            </div>
            <div class="content">
              <h2>Bienvenue ${adminName},</h2>
              <p>Félicitations ! La demande d'inscription de <strong>${schoolName}</strong> a été approuvée. Votre compte administrateur a été créé avec succès sur la plateforme EduNote.</p>

              <div class="credentials-box creds-fr">
                <h3 style="color: #2563eb; margin-top: 0;">Vos Identifiants de Connexion</h3>
                <div>
                  <div class="credential-label">Nom d'utilisateur :</div>
                  <div class="credential-value">${username}</div>
                </div>
                <div>
                  <div class="credential-label">Mot de passe temporaire :</div>
                  <div class="credential-value">${password}</div>
                </div>
              </div>

              <div class="warning">
                <strong>⚠️ Important :</strong> Lors de votre première connexion, vous devrez changer ce mot de passe temporaire.
              </div>

              <p>Pour vous connecter, rendez-vous sur la plateforme EduNote depuis votre navigateur.</p>

              <p>Cordialement,<br><strong>L'équipe EduNote</strong></p>
            </div>

            <!-- ==================== SÉPARATEUR ==================== -->
            <hr class="divider" />

            <!-- ==================== العربية ==================== -->
            <div class="header">
              <h1>EduNote</h1>
              <p>مدرستكم أصبحت نشطة الآن</p>
            </div>
            <div class="content ar-section">
              <h2>مرحباً ${adminName}،</h2>
              <p>تهانينا! تمت الموافقة على طلب تسجيل <strong>${schoolAr}</strong>. تم إنشاء حسابكم كمدير(ة) بنجاح على منصة EduNote.</p>

              <div class="credentials-box creds-ar">
                <h3 style="color: #2563eb; margin-top: 0;">بيانات الدخول الخاصة بكم</h3>
                <div>
                  <div class="credential-label">اسم المستخدم:</div>
                  <div class="credential-value" style="direction: ltr; text-align: left;">${username}</div>
                </div>
                <div>
                  <div class="credential-label">كلمة المرور المؤقتة:</div>
                  <div class="credential-value" style="direction: ltr; text-align: left;">${password}</div>
                </div>
              </div>

              <div class="warning-ar">
                <strong>⚠️ هام:</strong> عند أول تسجيل دخول، يجب عليكم تغيير كلمة المرور المؤقتة.
              </div>

              <p>للاتصال بالمنصة، توجهوا إلى منصة EduNote من متصفحكم.</p>

              <p>مع أطيب التحيات،<br><strong>فريق EduNote</strong></p>
            </div>

            <!-- ==================== FOOTER ==================== -->
            <div class="footer">
              <p>Cet email a été envoyé automatiquement, merci de ne pas y répondre.</p>
              <p>هذا البريد الإلكتروني تم إرساله تلقائياً، يرجى عدم الرد عليه.</p>
              <p>© ${new Date().getFullYear()} EduNote - Tous droits réservés / جميع الحقوق محفوظة</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'EduNote <noreply@contact.edunote-dz.com>',
        to: [adminEmail],
        subject: `Bienvenue sur EduNote - مرحباً بكم في EduNote - ${schoolName}`,
        html: emailHtml,
      }),
    });
  } catch (err) {
    console.error('Failed to send welcome email:', err);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { pending_school_id, user_id: bodyUserId } = await req.json();

    let superAdminVerified = false;

    const authHeader = req.headers.get('Authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');
      try {
        const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);
        if (!userError && user) {
          const { data: userData } = await supabaseClient
            .from('users').select('role').eq('id', user.id).maybeSingle();
          if (userData?.role === 'super_admin') superAdminVerified = true;
        }
      } catch (e) {
        console.log('Token auth failed, trying body user_id fallback');
      }
    }

    if (!superAdminVerified && bodyUserId) {
      const { data: userData } = await supabaseClient
        .from('users').select('role').eq('id', bodyUserId).maybeSingle();
      if (userData?.role === 'super_admin') superAdminVerified = true;
    }

    if (!superAdminVerified) throw new Error('Only super admins can approve schools');
    if (!pending_school_id) throw new Error('Missing required fields');

    const { data: pendingSchool } = await supabaseClient
      .from('pending_schools').select('*').eq('id', pending_school_id).maybeSingle();

    if (!pendingSchool) throw new Error('Pending school not found');

    if (pendingSchool.status === 'approved') {
      return new Response(
        JSON.stringify({ error: 'This school has already been approved' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let schoolId = pendingSchool.school_id;

    if (!schoolId) {
      const { data: newSchool, error: schoolError } = await supabaseClient
        .from('schools')
        .insert({
          name: pendingSchool.name,
          name_ar: pendingSchool.name_ar,
          city: pendingSchool.city,
          wilaya: pendingSchool.wilaya,
          address: pendingSchool.address,
          phone: pendingSchool.phone,
          email: pendingSchool.email,
          is_active: true,
        })
        .select().single();

      if (schoolError) throw new Error('Failed to create school: ' + schoolError.message);

      schoolId = newSchool.id;

      await supabaseClient
        .from('pending_schools')
        .update({ school_id: schoolId })
        .eq('id', pending_school_id);

      const schoolYear = getStandardSchoolYear();
      const { error: yearError } = await supabaseClient.from('school_years').insert({
        school_id: schoolId,
        name: schoolYear.name,
        start_date: schoolYear.start_date,
        end_date: schoolYear.end_date,
        is_active: true,
      });
      if (yearError) console.error('Failed to create school year:', yearError);

      try {
        await supabaseClient.rpc('initialize_default_subjects', { p_school_id: schoolId });
      } catch (subjectError) {
        console.error('Failed to initialize default subjects:', subjectError);
      }
    }

    const { data: existingAdmin } = await supabaseClient
      .from('users')
      .select('id, username, temporary_password, email, first_name, last_name')
      .eq('school_id', schoolId)
      .eq('role', 'admin')
      .maybeSingle();

    let result: any;

    if (existingAdmin) {
      result = existingAdmin;
    } else {
      const { data: adminResult, error: createError } = await supabaseClient.rpc('create_admin_with_auth', {
        p_school_id: schoolId,
        p_first_name: pendingSchool.admin_first_name,
        p_last_name: pendingSchool.admin_last_name,
        p_first_name_ar: pendingSchool.admin_first_name_ar || null,
        p_last_name_ar: pendingSchool.admin_last_name_ar || null,
        p_email: pendingSchool.admin_email || null,
        p_phone: pendingSchool.admin_phone || null,
      });

      if (createError) throw new Error(`Failed to create admin: ${createError.message}`);
      if (!adminResult || !adminResult.id) throw new Error('Admin creation returned no result');

      result = adminResult;
    }

    if (pendingSchool.admin_email) {
      await sendAdminWelcomeEmail(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? '',
        pendingSchool.admin_email,
        `${pendingSchool.admin_first_name} ${pendingSchool.admin_last_name}`,
        result.username,
        result.temporary_password,
        pendingSchool.name,
        pendingSchool.name_ar
      );
    }

    await supabaseClient
      .from('pending_schools')
      .update({ status: 'approved', updated_at: new Date().toISOString() })
      .eq('id', pending_school_id);

    return new Response(
      JSON.stringify({
        success: true,
        school_id: schoolId,
        admin: {
          user_id: result.id,
          username: result.username,
          password: result.temporary_password,
          email: result.email || pendingSchool.admin_email || '',
          first_name: result.first_name,
          last_name: result.last_name,
        },
        message: 'School approved and admin account created successfully',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Unknown error' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

