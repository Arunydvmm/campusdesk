import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

// GET /api/superadmin/students — list recorded student emails (directory)
export async function GET(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const q = (searchParams.get('q') || '').trim()
    const service = createServiceClient()

    let qb = service
      .from('student_emails')
      .select('id, email, name, source, created_at, last_seen_at, unsubscribed_at')
      .order('last_seen_at', { ascending: false })
      .limit(500) as any

    if (q) qb = qb.or(`email.ilike.%${q}%,name.ilike.%${q}%`)

    const { data, error, count } = await qb
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ students: data || [], count: count ?? (data || []).length })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
