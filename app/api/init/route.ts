import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET() {
  const url  = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key  = process.env.SUPABASE_SERVICE_ROLE_KEY
  const email    = process.env.SUPER_ADMIN_EMAIL    || 'superadmin@campusdesk.com'
  const password = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123456'
  const name     = process.env.SUPER_ADMIN_NAME     || 'Super Administrator'

  // Show exactly what env vars are present
  const envCheck = {
    NEXT_PUBLIC_SUPABASE_URL:      url      ? '✅ ' + url : '❌ MISSING',
    SUPABASE_SERVICE_ROLE_KEY:     key      ? '✅ set (length=' + key.length + ')' : '❌ MISSING',
    SUPER_ADMIN_EMAIL:             email,
    SUPER_ADMIN_PASSWORD:          password ? '✅ set (length=' + password.length + ')' : '❌ MISSING',
  }

  if (!url || !key) {
    return NextResponse.json({ error: 'Missing env vars', envCheck }, { status: 500 })
  }

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false }
  })

  const steps: string[] = []

  try {
    // Step 1: check existing super admin profile
    const { data: existingProfile, error: profileCheckError } = await supabase
      .from('profiles')
      .select('id, email, role, is_active')
      .eq('role', 'super_admin')
      .maybeSingle() as any

    steps.push('Profile check: ' + (profileCheckError ? 'ERROR: ' + profileCheckError.message : JSON.stringify(existingProfile)))

    // Step 2: list auth users to find any existing
    const { data: authList, error: listError } = await supabase.auth.admin.listUsers()
    if (listError) steps.push('List users error: ' + listError.message)

    const existingAuthUser = authList?.users?.find((u: any) => u.email === email)
    steps.push('Auth user exists: ' + (existingAuthUser ? 'YES id=' + existingAuthUser.id : 'NO'))

    let userId: string = ''

    if (existingAuthUser) {
      userId = existingAuthUser.id
      // Always update password to ensure it's correct
      const { error: updateErr } = await supabase.auth.admin.updateUserById(userId, {
        password,
        email_confirm: true
      })
      steps.push('Password update: ' + (updateErr ? 'ERROR: ' + updateErr.message : 'OK'))
    } else {
      // Create new user
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name }
      })
      if (createError) {
        steps.push('Create user ERROR: ' + createError.message)
        return NextResponse.json({ error: createError.message, steps, envCheck }, { status: 500 })
      }
      userId = newUser.user.id
      steps.push('Created auth user: ' + userId)
    }

    // Step 3: upsert profile
    const { error: upsertError } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        email,
        full_name: name,
        role: 'super_admin',
        is_active: true,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' }) as any

    steps.push('Profile upsert: ' + (upsertError ? 'ERROR: ' + upsertError.message : 'OK'))

    // Step 4: verify the profile now exists
    const { data: verify } = await supabase
      .from('profiles')
      .select('id, email, role, is_active')
      .eq('id', userId)
      .single() as any

    steps.push('Verification: ' + JSON.stringify(verify))

    // Step 5: test sign in to confirm credentials work
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    const anonClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } })
    const { data: signInTest, error: signInError } = await anonClient.auth.signInWithPassword({ email, password })
    steps.push('Sign-in test: ' + (signInError ? 'FAILED - ' + signInError.message : 'SUCCESS - user=' + signInTest?.user?.id))

    if (signInError) {
      return NextResponse.json({
        error: 'User created but sign-in test FAILED: ' + signInError.message,
        steps, envCheck
      }, { status: 500 })
    }

    // Sign out test session
    await anonClient.auth.signOut()

    return NextResponse.json({
      success: true,
      message: 'Super admin ready! Sign-in test PASSED.',
      loginUrl: '/superadmin-login',
      email,
      steps,
      envCheck
    })

  } catch (e: any) {
    return NextResponse.json({ error: e.message, steps, envCheck }, { status: 500 })
  }
}
