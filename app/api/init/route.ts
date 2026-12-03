import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET() {
  const url      = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key      = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const email    = process.env.SUPER_ADMIN_EMAIL    || 'superadmin@campusdesk.com'
  const password = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123456'
  const name     = process.env.SUPER_ADMIN_NAME     || 'Super Administrator'
  const userId   = '00bde98f-168b-4a52-b040-f8764d161164' // known user ID from diagnostics

  if (!url || !key) {
    return NextResponse.json({ error: 'Missing SUPABASE env vars' }, { status: 500 })
  }

  // Use service role with explicit headers
  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    db: { schema: 'public' },
    global: { headers: { Authorization: `Bearer ${key}`, apikey: key } }
  })

  const steps: string[] = []

  try {
    // Update password just in case
    const { error: pwErr } = await supabase.auth.admin.updateUserById(userId, {
      password, email_confirm: true
    })
    steps.push(pwErr ? '❌ password update: ' + pwErr.message : '✅ password updated')

    // Try inserting profile using service_role key - should bypass RLS
    // Use raw SQL via RPC if available, otherwise try the REST API
    let profileOk = false

    // Attempt 1: direct upsert
    const { error: e1 } = await supabase.from('profiles').upsert({
      id: userId, email, full_name: name,
      role: 'super_admin', is_active: true
    }, { onConflict: 'id' }) as any
    if (!e1) { profileOk = true; steps.push('✅ profile upsert OK') }
    else steps.push('⚠️ upsert failed: ' + e1.message)

    if (!profileOk) {
      // Attempt 2: SQL via postgres function
      const { error: e2 } = await supabase.rpc('exec_sql', {
        query: `INSERT INTO profiles (id,email,full_name,role,is_active,created_at,updated_at) VALUES ('${userId}','${email}','${name}','super_admin',true,NOW(),NOW()) ON CONFLICT(id) DO UPDATE SET role='super_admin',is_active=true,updated_at=NOW()`
      }) as any
      if (!e2) { profileOk = true; steps.push('✅ SQL insert OK') }
      else steps.push('⚠️ SQL insert failed: ' + e2.message)
    }

    if (!profileOk) {
      // Attempt 3: auth.admin.updateUserById with metadata then check auth.users
      // The profile might need to be created differently - let's check if profiles
      // table has a trigger that creates it from auth.users
      steps.push('❌ All insert attempts failed - RLS is blocking service role')
      steps.push('ACTION REQUIRED: Run this SQL in Supabase SQL Editor:')
      steps.push(`INSERT INTO profiles (id,email,full_name,role,is_active,created_at,updated_at) VALUES ('${userId}','${email}','${name}','super_admin',true,NOW(),NOW()) ON CONFLICT(id) DO UPDATE SET role='super_admin',is_active=true;`)

      return NextResponse.json({
        partialSuccess: true,
        authUserExists: true,
        profileMissing: true,
        userId,
        steps,
        manualFix: `Run this ONE LINE in Supabase SQL Editor to fix:\n\nINSERT INTO profiles (id,email,full_name,role,is_active,created_at,updated_at) VALUES ('${userId}','${email}','${name}','super_admin',true,NOW(),NOW()) ON CONFLICT(id) DO UPDATE SET role='super_admin',is_active=true;`
      })
    }

    // Verify sign-in now works
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    const anonClient = createClient(url, anonKey)
    const { data: signIn, error: signInErr } = await anonClient.auth.signInWithPassword({ email, password })
    await anonClient.auth.signOut()

    steps.push(signInErr ? '❌ sign-in: ' + signInErr.message : '✅ sign-in PASSED')

    return NextResponse.json({ success: true, steps, email, loginUrl: '/superadmin-login' })

  } catch (e: any) {
    return NextResponse.json({ error: e.message, steps }, { status: 500 })
  }
}
