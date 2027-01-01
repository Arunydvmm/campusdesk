import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'
import { recordStudentEmail } from '@/lib/student-emails'

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { title, description, category, priority, resource_id } = await request.json()
    if (!title || !description) return NextResponse.json({ error: 'Title and description required' }, { status: 400 })

    const service = createServiceClient()
    const { data, error } = await service.from('queries').insert({
      user_id:     session.user.id,
      title,
      description,
      category:    category || 'general',
      priority:    priority || 'low',
      resource_id: resource_id || null,
      status:      'pending',
    }).select().single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Record the student's email for future announcements
    try {
      const { data: prof } = await service.from('profiles').select('email, full_name').eq('id', session.user.id).single() as any
      if (prof?.email) {
        await recordStudentEmail(service, { email: prof.email, name: prof.full_name, source: 'query', userId: session.user.id })
      }
    } catch {}

    return NextResponse.json({ success: true, query: data })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function GET(request: Request) {
  try {
    const session = await getSession()
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const service = createServiceClient()
    const { data } = await service.from('queries')
      .select('id, title, status, category, priority, created_at')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false }) as any

    return NextResponse.json({ queries: data || [] })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
