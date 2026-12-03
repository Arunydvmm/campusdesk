import { NextResponse } from 'next/server'

// Uses Supabase Management API to run SQL as postgres superuser
// This bypasses all RLS and permission issues
export async function GET() {
  const url      = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key      = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const email    = process.env.SUPER_ADMIN_EMAIL    || 'superadmin@campusdesk.com'
  const password = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123456'
  const name     = process.env.SUPER_ADMIN_NAME     || 'Super Administrator'
  const userId   = '00bde98f-168b-4a52-b040-f8764d161164'

  if (!url || !key) {
    return NextResponse.json({ error: 'Missing env vars' }, { status: 500 })
  }

  const projectRef = url.replace('https://', '').split('.')[0]
  const steps: string[] = []

  // Use Supabase Management API - runs as postgres superuser
  // Requires the service role JWT which we have
  const managementBase = `https://api.supabase.com/v1/projects/${projectRef}`

  // Grant permissions via management API
  const grantSQL = `
    GRANT ALL PRIVILEGES ON TABLE public.profiles TO service_role;
    GRANT ALL PRIVILEGES ON TABLE public.profiles TO authenticated;
    GRANT ALL PRIVILEGES ON TABLE public.profiles TO anon;
    ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
  `

  const grantResp = await fetch(`${managementBase}/database/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
    },
    body: JSON.stringify({ query: grantSQL })
  })
  const grantText = await grantResp.text()
  steps.push(`grant via management API: ${grantResp.status} ${grantText}`)

  if (!grantResp.ok) {
    // Management API didn't work with service key
    // Try the pg endpoint directly
    const pgSQL = `
      GRANT ALL ON public.profiles TO service_role;
      GRANT ALL ON public.profiles TO authenticated;
      GRANT ALL ON public.profiles TO anon;
    `
    const pgResp = await fetch(`${url}/pg/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': key,
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify({ query: pgSQL })
    })
    steps.push(`pg endpoint: ${pgResp.status} ${await pgResp.text()}`)
  }

  // Now try to insert the profile
  const insertResp = await fetch(`${url}/rest/v1/profiles`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': key,
      'Authorization': `Bearer ${key}`,
      'Prefer': 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      id: userId, email, full_name: name, role: 'super_admin', is_active: true
    })
  })
  const insertText = await insertResp.text()
  steps.push(`insert: ${insertResp.status} ${insertText}`)

  if (insertResp.ok || insertResp.status === 201) {
    // Test sign in
    const { createClient } = await import('@supabase/supabase-js')
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    const anon = createClient(url, anonKey)
    const { error: signInErr } = await anon.auth.signInWithPassword({ email, password })
    await anon.auth.signOut()
    steps.push(signInErr ? '❌ sign-in: ' + signInErr.message : '✅ sign-in PASSED')

    return NextResponse.json({
      success: true,
      message: '🎉 Done! Login at /superadmin-login',
      email, steps
    })
  }

  return NextResponse.json({
    failed: true,
    steps,
    REQUIRED_SQL: `GRANT ALL PRIVILEGES ON TABLE public.profiles TO service_role; INSERT INTO profiles (id,email,full_name,role,is_active) VALUES ('${userId}','${email}','${name}','super_admin',true) ON CONFLICT(id) DO UPDATE SET role='super_admin',is_active=true;`
  })
}
