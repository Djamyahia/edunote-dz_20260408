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

function generateUsername(studentName: string, relationship: string): string {
  const base = `${studentName.toLowerCase()}.${relationship}`.replace(/[^a-z.]/g, '');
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
      .select('role, school_id')
      .eq('id', user.id)
      .single();

    if (!userData || userData.role !== 'admin') {
      throw new Error('Only admins can create parent accounts');
    }

    const { student_id } = await req.json();

    const { data: student } = await supabaseClient
      .from('students')
      .select('id, users!students_id_fkey(first_name, last_name, school_id)')
      .eq('id', student_id)
      .single();

    if (!student) {
      throw new Error('Student not found');
    }

    const createdParents = [];
    const relationships = ['father', 'mother'];
    const studentFullName = `${student.users.first_name}${student.users.last_name}`;

    for (const relationship of relationships) {
      const { data: result, error: rpcError } = await supabaseClient.rpc('create_user_with_credentials', {
        p_school_id: student.users.school_id,
        p_first_name: relationship === 'father' ? 'Pere' : 'Mere',
        p_last_name: student.users.last_name,
        p_first_name_ar: '',
        p_last_name_ar: '',
        p_role: 'parent',
        p_gender: relationship === 'father' ? 'M' : 'F',
        p_date_of_birth: null,
        p_phone: null,
        p_address: null,
        p_email: null
      });

      if (rpcError) throw rpcError;

      await supabaseClient
        .from('parent_students')
        .insert({
          parent_id: result.id,
          student_id: student_id,
          relationship: relationship
        });

      const activationCode = crypto.randomUUID().substring(0, 8).toUpperCase();

      await supabaseClient
        .from('account_activations')
        .insert({
          user_id: result.id,
          activation_code: activationCode,
          is_activated: false
        });

      createdParents.push({
        user_id: result.id,
        username: result.username,
        password: result.temporary_password,
        email: result.email,
        relationship: relationship,
        activation_code: activationCode
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        parents: createdParents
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