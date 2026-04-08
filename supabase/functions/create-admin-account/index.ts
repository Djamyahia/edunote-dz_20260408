import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function generatePassword(): string {
  const length = 12;
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
}

function generateUsername(firstName: string, lastName: string): string {
  const base = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`.replace(/[^a-z.]/g, '');
  const random = Math.floor(Math.random() * 10000);
  return `${base}${random}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    const { first_name, last_name, first_name_ar, last_name_ar, email, phone, school_id, creator_user_id } = await req.json();

    let creatorData = null;

    const authHeader = req.headers.get('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');

      const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

      console.log('Auth user check:', { userId: user?.id, error: userError?.message });

      if (!userError && user) {
        const { data, error: selectError } = await supabaseClient
          .from('users')
          .select('role, school_id')
          .eq('id', user.id)
          .maybeSingle();

        console.log('User data from public.users:', { data, error: selectError?.message });

        if (data) {
          creatorData = data;
        }
      }
    }

    if (!creatorData && creator_user_id) {
      console.log('Trying with creator_user_id:', creator_user_id);
      const { data, error: selectError } = await supabaseClient
        .from('users')
        .select('role, school_id')
        .eq('id', creator_user_id)
        .maybeSingle();

      console.log('Creator user data:', { data, error: selectError?.message });

      if (data) {
        creatorData = data;
      }
    }

    console.log('Final creatorData:', creatorData);

    if (!creatorData || (creatorData.role !== 'admin' && creatorData.role !== 'super_admin')) {
      throw new Error('Only admins and super_admins can create admin accounts');
    }

    if (!first_name || !last_name) {
      throw new Error('First name and last name are required');
    }

    const targetSchoolId = school_id || creatorData.school_id;

    if (!targetSchoolId) {
      throw new Error('School ID is required');
    }

    const { data: result, error: createError } = await supabaseClient.rpc('create_admin_with_auth', {
      p_school_id: targetSchoolId,
      p_first_name: first_name,
      p_last_name: last_name,
      p_first_name_ar: first_name_ar || null,
      p_last_name_ar: last_name_ar || null,
      p_email: email || null,
      p_phone: phone || null
    });

    if (createError) {
      console.error('create_admin_with_auth error:', createError);
      throw new Error(`Failed to create admin: ${createError.message}`);
    }

    if (!result || !result.id) {
      throw new Error('Admin creation returned no result');
    }

    const { data: schoolData } = await supabaseClient
      .from('schools')
      .select('name')
      .eq('id', targetSchoolId)
      .single();

    const schoolName = schoolData?.name || 'École';

    if (email && email.trim() !== '') {
      try {
        console.log('Attempting to send admin credentials email to:', email);
        const emailResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/send-admin-credentials`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`
          },
          body: JSON.stringify({
            adminEmail: email,
            adminName: `${first_name} ${last_name}`,
            username: result.username,
            password: result.temporary_password,
            schoolName: schoolName
          })
        });

        if (!emailResponse.ok) {
          const errorText = await emailResponse.text();
          console.error('Email API response error:', errorText);
        } else {
          const emailResult = await emailResponse.json();
          console.log('Email sent successfully:', emailResult);
        }
      } catch (emailError) {
        console.error('Failed to send credentials email:', emailError);
      }
    } else {
      console.log('No email provided or email is empty, skipping email send');
    }

    return new Response(
      JSON.stringify({
        success: true,
        admin: {
          user_id: result.id,
          username: result.username,
          password: result.temporary_password,
          activation_code: result.activation_code,
          email: result.email || email || '',
          first_name: result.first_name,
          last_name: result.last_name,
          phone: phone || ''
        }
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});