import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Debug endpoint - shows if super admin exists (no passwords exposed)
// Remove this file after setup is complete
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  const envStatus = {
    NEXT_PUBLIC_SUPABASE_URL: url ? '✅ Set' : '❌ Missing',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey ? '✅ Set (' + anonKey.slice(0, 20) + '...)' : '❌ Missing',
    SUPABASE_SERVICE_ROLE_KEY: serviceKey ? '✅ Set (' + serviceKey.slice(0, 20) + '...)' : '❌ Missing',
    SUPER_ADMIN_EMAIL: process.env.SUPER_ADMIN_EMAIL ? '✅ ' + process.env.SUPER_ADMIN_EMAIL : '❌ Missing',
    SUPER_ADMIN_PASSWORD: process.env.SUPER_ADMIN_PASSWORD ? '✅ Set (hidden)' : '❌ Missing',
  }

  if (!url || !serviceKey) {
    return NextResponse.json({ envStatus, error: 'Supabase credentials missing' })
  }

  try {
    const supabase = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    })

    // Check profiles table for super_admin
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, role, is_active, created_at')
      .eq('role', 'super_admin')

    // Check auth users table
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers()
    const superAdminAuthUsers = authUsers?.users?.filter(u =>
      profiles?.some(p => p.id === u.id)
    ).map(u => ({
      id: u.id,
      email: u.email,
      email_confirmed: u.email_confirmed_at ? '✅ Confirmed' : '❌ Not confirmed',
      last_sign_in: u.last_sign_in_at || 'Never',
    }))

    return NextResponse.json({
      envStatus,
      superAdminProfiles: profiles || [],
      superAdminAuthUsers: superAdminAuthUsers || [],
      profilesError: profilesError?.message,
      authError: authError?.message,
      instructions: profiles && profiles.length > 0
        ? 'Super admin exists. Try logging in at /superadmin-login'
        : 'No super admin found. Run migration 005_create_superadmin.sql in Supabase SQL Editor',
    })
  } catch (e: any) {
    return NextResponse.json({ envStatus, error: e.message })
  }
}
