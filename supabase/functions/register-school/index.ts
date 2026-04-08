import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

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

    const { name, name_ar, city, wilaya, address, phone, email, admin_first_name, admin_last_name, admin_email } = await req.json();

    if (!name || !email || !admin_first_name || !admin_last_name || !admin_email) {
      throw new Error('Missing required fields');
    }

    const { data, error } = await supabaseClient
      .from('pending_schools')
      .insert({
        name,
        name_ar,
        city,
        wilaya,
        address,
        phone,
        email,
        admin_first_name,
        admin_last_name,
        admin_email,
        status: 'pending'
      })
      .select()
      .single();

    if (error) {
      console.error('Error inserting pending school:', error);
      throw new Error(error.message || 'Failed to register school');
    }

    return new Response(
      JSON.stringify({
        success: true,
        school_id: data.id,
        message: 'School registration submitted successfully'
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Unknown error' }),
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
