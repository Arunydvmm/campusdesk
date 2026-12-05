import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

// POST /api/auth/log-login — record a login attempt (success or failure)
export async function POST(request: Request) {
  try {
    const { email, success = true } = await request.json()
    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'email required' }, { status: 400 })
    }

    const service = createServiceClient()

    const { data: profile } = await service
      .from('profiles')
      .select('id, role')
      .eq('email', email)
      .maybeSingle() as any

    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      null
    const userAgent = request.headers.get('user-agent') || null

    await service.from('login_history').insert({
      user_id:    profile?.id || null,
      email,
      role:       profile?.role || null,
      success:    !!success,
      ip_address: ip,
      user_agent: userAgent,
    } as any)

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
