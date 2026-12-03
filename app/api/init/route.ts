import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET() {
  const url      = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key      = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const email    = process.env.SUPER_ADMIN_EMAIL    || 'superadmin@campusdesk.com'
  const password = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123456'
  const name     = process.env.SUPER_ADMIN_NAME     || 'Super Administrator'
  const knownId  = '00bde98f-168b-4a52-b040-f8764d161164'

  if (!url || !key) {
    return NextResponse.json({ error: 'Missing SUPABASE env vars' }, { status: 500 })
  }

  const steps: string[] = []

  // Service client - bypasses RLS when properly configured
  const sb = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  })

  try {
    // 1. Ensure password is correct
    const { error: pwErr } = await sb.auth.admin.updateUserById(knownId, {
      password, email_confirm: true
    })
    steps.push(pwErr ? '❌ password: ' + pwErr.message : '✅ password ok')

    // 2. Try SQL directly via postgres REST endpoint
    // Supabase exposes a /rest/v1/rpc endpoint we can use
    // But better: use the pg connection via supabase-js admin
    
    // Try upsert with explicit schema
    const { error: e1 } = await sb
      .schema('public')
      .from('profiles')
      .upsert({
        id: knownId,
        email,
        full_name: name,
        role: 'super_admin',
        is_active: true,
      }, { onConflict: 'id' }) as any

    if (!e1) {
      steps.push('✅ profile created via schema upsert')
    } else {
      steps.push('⚠️ schema upsert: ' + e1.message)

      // Try raw SQL via Supabase postgres API
      const pgUrl = url.replace('https://', 'https://').replace('.supabase.co', '.supabase.co') + '/rest/v1/profiles'
      const r = await fetch(pgUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': key,
          'Authorization': `Bearer ${key}`,
          'Prefer': 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: knownId,
          email,
          full_name: name,
          role: 'super_admin',
          is_active: true,
        })
      })
      const rText = await r.text()
      steps.push(r.ok ? '✅ REST insert ok' : '❌ REST insert: ' + r.status + ' ' + rText)

      if (!r.ok) {
        // Last resort: provide exact curl command
        return NextResponse.json({
          error: 'Cannot insert profile automatically due to RLS',
          steps,
          MANUAL_FIX: {
            instruction: 'Go to Supabase → Authentication → Users → find user 00bde98f → then go to Table Editor → profiles → Insert row',
            id: knownId,
            email,
            full_name: name,
            role: 'super_admin',
            is_active: true,
            OR_run_this_SQL: `INSERT INTO profiles (id,email,full_name,role,is_active) SELECT '${knownId}','${email}','${name}','super_admin',true WHERE NOT EXISTS (SELECT 1 FROM profiles WHERE id='${knownId}');`
          }
        }, { status: 500 })
      }
    }

    // 3. Verify profile exists
    const { data: verify, error: vErr } = await sb
      .from('profiles')
      .select('id, email, role, is_active')
      .eq('id', knownId)
      .single() as any

    steps.push('verify: ' + (vErr ? vErr.message : JSON.stringify(verify)))

    if (!verify) {
      return NextResponse.json({
        error: 'Profile still not found after insert attempt',
        steps,
        MANUAL_SQL: `INSERT INTO profiles (id,email,full_name,role,is_active) VALUES ('${knownId}','${email}','${name}','super_admin',true) ON CONFLICT(id) DO UPDATE SET role='super_admin',is_active=true;`
      }, { status: 500 })
    }

    // 4. Test sign in
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    const anon = createClient(url, anonKey)
    const { error: signInErr } = await anon.auth.signInWithPassword({ email, password })
    await anon.auth.signOut()
    steps.push(signInErr ? '❌ sign-in: ' + signInErr.message : '✅ sign-in PASSED')

    return NextResponse.json({
      success: true,
      message: '🎉 Done! Go to /superadmin-login',
      email, steps, profile: verify
    })

  } catch (e: any) {
    return NextResponse.json({ error: e.message, steps }, { status: 500 })
  }
}
