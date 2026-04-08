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
  const random = Math.floor(Math.random() * 1000);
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

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    const { data: userData } = await supabaseClient
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!userData || userData.role !== 'admin') {
      throw new Error('Only admins can create student accounts');
    }

    const { studentData } = await req.json();

    const { data: result, error: rpcError } = await supabaseClient.rpc('create_user_with_credentials', {
      p_school_id: studentData.school_id,
      p_first_name: studentData.first_name,
      p_last_name: studentData.last_name,
      p_first_name_ar: '',
      p_last_name_ar: '',
      p_role: 'student',
      p_gender: studentData.gender || 'M',
      p_date_of_birth: studentData.date_of_birth || null,
      p_phone: studentData.phone || null,
      p_address: studentData.address || null,
      p_email: null
    });

    if (rpcError) throw rpcError;

    const activationCode = crypto.randomUUID().substring(0, 8).toUpperCase();

    await supabaseClient
      .from('account_activations')
      .insert({
        user_id: result.id,
        activation_code: activationCode,
        is_activated: false
      });

    return new Response(
      JSON.stringify({
        success: true,
        credentials: {
          user_id: result.id,
          username: result.username,
          password: result.temporary_password,
          email: result.email,
          activation_code: activationCode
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