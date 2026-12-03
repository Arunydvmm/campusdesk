import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    // Get the current user from the session cookie
    const supabase = await createServerClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ role: null, error: 'Not authenticated' }, { status: 401 })
    }

    // Use service role to read profile (bypasses RLS completely)
    const serviceUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

    if (!serviceKey) {
      // Fallback: try with the session client
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, is_active, full_name')
        .eq('id', user.id)
        .single() as any

      return NextResponse.json({
        role: profile?.role || null,
        is_active: profile?.is_active ?? false,
        full_name: profile?.full_name || null,
      })
    }

    const serviceClient = createClient(serviceUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    })

    const { data: profile, error: profileError } = await serviceClient
      .from('profiles')
      .select('role, is_active, full_name')
      .eq('id', user.id)
      .single() as any

    if (profileError || !profile) {
      return NextResponse.json({
        role: null,
        error: 'Profile not found for user ' + user.id,
        userId: user.id,
        profileError: profileError?.message,
        fix: 'Run this SQL in Supabase: INSERT INTO profiles (id,email,full_name,role,is_active,created_at,updated_at) VALUES (\'' + user.id + '\',\'' + user.email + '\',\'Super Administrator\',\'super_admin\',true,NOW(),NOW()) ON CONFLICT(id) DO UPDATE SET role=\'super_admin\',is_active=true;'
      }, { status: 404 })
    }

    return NextResponse.json({
      role: profile.role,
      is_active: profile.is_active,
      full_name: profile.full_name,
    })
  } catch (e: any) {
    return NextResponse.json({ role: null, error: e.message }, { status: 500 })
  }
}
