import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET() {
  const url      = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key      = process.env.SUPABASE_SERVICE_ROLE_KEY
  const email    = process.env.SUPER_ADMIN_EMAIL    || 'superadmin@campusdesk.com'
  const password = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123456'
  const name     = process.env.SUPER_ADMIN_NAME     || 'Super Administrator'

  if (!url || !key) {
    return NextResponse.json({
      error: 'Missing env vars',
      NEXT_PUBLIC_SUPABASE_URL: url ? '✅' : '❌ MISSING',
      SUPABASE_SERVICE_ROLE_KEY: key ? '✅' : '❌ MISSING',
    }, { status: 500 })
  }

  // Service role client - must bypass RLS
  const supabase = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        // Force service role - this header bypasses RLS
        Authorization: `Bearer ${key}`,
        apikey: key,
      }
    }
  })

  const steps: string[] = []

  try {
    // Step 1: Check/create auth user
    let userId = ''

    const { data: authList } = await supabase.auth.admin.listUsers()
    const existing = authList?.users?.find((u: any) => u.email === email)

    if (existing) {
      userId = existing.id
      await supabase.auth.admin.updateUserById(userId, { password, email_confirm: true })
      steps.push('✅ Auth user updated: ' + userId)
    } else {
      const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
        email, password, email_confirm: true,
        user_metadata: { full_name: name }
      })
      if (createErr) return NextResponse.json({ error: 'Auth create failed: ' + createErr.message, steps }, { status: 500 })
      userId = newUser.user.id
      steps.push('✅ Auth user created: ' + userId)
    }

    // Step 2: Insert profile using raw SQL via RPC to bypass RLS completely
    const { error: rpcError } = await supabase.rpc('create_super_admin_profile', {
      p_id:        userId,
      p_email:     email,
      p_full_name: name,
    }) as any

    if (rpcError) {
      steps.push('⚠️ RPC failed: ' + rpcError.message + ' — trying direct insert')

      // Fallback: direct upsert (service role should bypass RLS)
      const { error: upsertError } = await supabase
        .from('profiles')
        .upsert({
          id:         userId,
          email,
          full_name:  name,
          role:       'super_admin',
          is_active:  true,
        }, { onConflict: 'id' }) as any

      if (upsertError) {
        steps.push('❌ Direct upsert failed: ' + upsertError.message)
        return NextResponse.json({
          error: upsertError.message,
          fix: 'Run this SQL in Supabase SQL Editor:\n\nINSERT INTO profiles (id, email, full_name, role, is_active) VALUES (\'' + userId + '\', \'' + email + '\', \'' + name + '\', \'super_admin\', true) ON CONFLICT (id) DO UPDATE SET role=\'super_admin\', is_active=true;',
          steps
        }, { status: 500 })
      }
      steps.push('✅ Direct upsert succeeded')
    } else {
      steps.push('✅ RPC profile creation succeeded')
    }

    // Step 3: Verify sign-in works
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    const anonClient = createClient(url, anonKey)
    const { data: signIn, error: signInErr } = await anonClient.auth.signInWithPassword({ email, password })
    await anonClient.auth.signOut()

    if (signInErr) {
      steps.push('❌ Sign-in test failed: ' + signInErr.message)
      return NextResponse.json({ error: 'Sign-in test failed: ' + signInErr.message, steps }, { status: 500 })
    }

    steps.push('✅ Sign-in test PASSED')

    return NextResponse.json({
      success: true,
      message: '🎉 Super admin is ready!',
      email,
      loginUrl: '/superadmin-login',
      steps,
    })

  } catch (e: any) {
    return NextResponse.json({ error: e.message, steps }, { status: 500 })
  }
}
