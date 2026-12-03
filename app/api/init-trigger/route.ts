import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Creates a database trigger + function via Supabase's SQL API
// The trigger auto-creates profiles when auth users are created
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!

  if (!url || !key) {
    return NextResponse.json({ error: 'Missing env vars' }, { status: 500 })
  }

  const steps: string[] = []
  const sb = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  })

  // SQL to create trigger function
  const triggerSQL = `
    CREATE OR REPLACE FUNCTION public.handle_new_user()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER SET search_path = public
    AS $$
    BEGIN
      INSERT INTO public.profiles (id, email, full_name, role, is_active, created_at, updated_at)
      VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'role', 'student'),
        true,
        NOW(),
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        updated_at = NOW();
      RETURN NEW;
    END;
    $$;

    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
  `

  // Try to execute via RPC
  const { error: triggerErr } = await sb.rpc('exec_sql', { query: triggerSQL }) as any
  steps.push(triggerErr ? '⚠️ trigger RPC failed: ' + triggerErr.message : '✅ trigger created')

  // Now directly upsert the profile for existing user
  const userId   = '00bde98f-168b-4a52-b040-f8764d161164'
  const email    = process.env.SUPER_ADMIN_EMAIL    || 'superadmin@campusdesk.com'
  const password = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123456'
  const name     = process.env.SUPER_ADMIN_NAME     || 'Super Administrator'

  // Update user metadata with role info
  await sb.auth.admin.updateUserById(userId, {
    email_confirm: true,
    user_metadata: { full_name: name, role: 'super_admin' }
  })
  steps.push('✅ user metadata updated with role=super_admin')

  // Try upsert again
  const { error: upsertErr } = await sb
    .from('profiles')
    .upsert({ id: userId, email, full_name: name, role: 'super_admin', is_active: true },
      { onConflict: 'id' }) as any

  if (!upsertErr) {
    steps.push('✅ profile upserted!')
  } else {
    steps.push('❌ upsert still failed: ' + upsertErr.message)

    // Last resort: use fetch with postgres role
    const r = await fetch(`${url}/rest/v1/profiles`, {
      method: 'POST',
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates,return=minimal',
        'X-Client-Info': 'service-role',
      },
      body: JSON.stringify({
        id: userId, email, full_name: name, role: 'super_admin', is_active: true
      })
    })
    const rt = await r.text()
    steps.push(`fetch: ${r.status} ${rt}`)
  }

  // Verify
  const { data: profile } = await sb.from('profiles').select('*').eq('id', userId).single() as any
  steps.push('profile: ' + JSON.stringify(profile))

  if (profile?.role === 'super_admin') {
    return NextResponse.json({
      success: true,
      message: '✅ Profile created! Login at /superadmin-login',
      email, steps
    })
  }

  return NextResponse.json({ partial: true, steps, userId, email })
}
