import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const superAdminEmail = process.env.SUPER_ADMIN_EMAIL
    const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD
    const superAdminName = process.env.SUPER_ADMIN_NAME || 'Super Administrator'

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: 'Missing Supabase credentials' },
        { status: 500 }
      )
    }

    if (!superAdminEmail || !superAdminPassword) {
      return NextResponse.json(
        { error: 'Super admin credentials not configured. Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD environment variables.' },
        { status: 400 }
      )
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    // Check if super admin already exists
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, email, role')
      .eq('email', superAdminEmail)
      .single()

    if (existingProfile) {
      // Update to super_admin if not already
      if (existingProfile.role !== 'super_admin') {
        await supabase
          .from('profiles')
          .update({ role: 'super_admin', is_active: true })
          .eq('id', existingProfile.id)

        return NextResponse.json({
          success: true,
          message: 'Existing user updated to super_admin',
          email: superAdminEmail
        })
      }

      return NextResponse.json({
        success: true,
        message: 'Super admin already exists',
        email: superAdminEmail
      })
    }

    // Create new super admin user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: superAdminEmail,
      password: superAdminPassword,
      email_confirm: true,
      user_metadata: {
        full_name: superAdminName
      }
    })

    if (authError) {
      return NextResponse.json(
        { error: 'Failed to create user: ' + authError.message },
        { status: 500 }
      )
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'User creation failed' },
        { status: 500 }
      )
    }

    // Create profile
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        email: superAdminEmail,
        full_name: superAdminName,
        role: 'super_admin',
        is_active: true
      })

    if (profileError) {
      return NextResponse.json(
        { error: 'Failed to create profile: ' + profileError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Super admin created successfully',
      email: superAdminEmail,
      loginUrl: '/superadmin'
    })

  } catch (error: any) {
    console.error('Error creating super admin:', error)
    return NextResponse.json(
      { error: error.message || 'Unexpected error occurred' },
      { status: 500 }
    )
  }
}
