import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Called after sign-in to check the user's role server-side
// Server-side Supabase client can read profiles with the user's session
export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return NextResponse.json({ role: null }, { status: 401 })

    // Try reading profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, is_active, full_name')
      .eq('id', user.id)
      .single() as any

    if (!profile) {
      // Profile missing — check using service role
      const { createServiceClient } = await import('@/lib/supabase/server')
      const service = createServiceClient()
      const { data: sp } = await service
        .from('profiles')
        .select('role, is_active, full_name')
        .eq('id', user.id)
        .single() as any

      return NextResponse.json({
        role: sp?.role || null,
        is_active: sp?.is_active ?? false,
        full_name: sp?.full_name || null,
        source: 'service'
      })
    }

    return NextResponse.json({
      role: profile.role,
      is_active: profile.is_active,
      full_name: profile.full_name,
      source: 'anon'
    })
  } catch (e: any) {
    return NextResponse.json({ role: null, error: e.message }, { status: 500 })
  }
}
