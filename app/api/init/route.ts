import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// One-time initialization endpoint
// Visit: /api/init to create the super admin
// This uses the proper Supabase Auth API (not raw SQL)
// DELETE THIS FILE after first use

export async function GET() {
  const url  = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key  = process.env.SUPABASE_SERVICE_ROLE_KEY
  const email    = process.env.SUPER_ADMIN_EMAIL    || 'superadmin@campusdesk.com'
  const password = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123456'
  const name     = process.env.SUPER_ADMIN_NAME     || 'Super Administrator'

  if (!url || !key) {
    return NextResponse.json({
      error: 'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables',
      fix: 'Add these in Vercel → Project Settings → Environment Variables'
    }, { status: 500 })
  }

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false }
  })

  try {
    // Check if super admin already exists
    const { data: existing } = await supabase
      .from('profiles')
      .select('id, email, role')
      .eq('role', 'super_admin')
      .maybeSingle() as any

    if (existing) {
      return NextResponse.json({
        message: 'Super admin already exists',
        email: existing.email,
        loginUrl: '/superadmin-login',
        status: 'already_exists'
      })
    }

    // Try to find existing auth user
    const { data: authList } = await supabase.auth.admin.listUsers()
    const existingAuthUser = authList?.users?.find(u => u.email === email)

    let userId: string

    if (existingAuthUser) {
      userId = existingAuthUser.id
      // Update password
      await supabase.auth.admin.updateUserById(userId, {
        password,
        email_confirm: true
      })
    } else {
      // Create new auth user using admin API
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name }
      })

      if (createError) {
        return NextResponse.json({
          error: 'Failed to create auth user: ' + createError.message
        }, { status: 500 })
      }

      userId = newUser.user.id
    }

    // Create or update profile
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        email,
        full_name: name,
        role: 'super_admin',
        is_active: true
      }, { onConflict: 'id' }) as any

    if (profileError) {
      return NextResponse.json({
        error: 'Failed to create profile: ' + profileError.message
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Super admin created successfully!',
      email,
      password: '(as set in SUPER_ADMIN_PASSWORD env var)',
      loginUrl: '/superadmin-login',
      nextStep: 'Visit /superadmin-login and sign in'
    })

  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
