import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

export async function GET(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const { searchParams } = new URL(request.url)
    const courseId = searchParams.get('course_id')
    const service = createServiceClient()
    let q = service.from('semesters').select('*').order('semester_number') as any
    if (courseId) q = q.eq('course_id', courseId)
    const { data, error } = await q
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data || [])
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const body = await request.json()
    const { course_id, semester_number, name, short_name } = body
    if (!course_id || !semester_number) return NextResponse.json({ error: 'course_id and semester_number required' }, { status: 400 })
    const service = createServiceClient()
    const { data, error } = await service.from('semesters').insert({
      course_id,
      semester_number: parseInt(semester_number),
      name: name || `Semester ${semester_number}`,
      short_name: short_name || `Sem ${semester_number}`,
      is_active: true,
    }).select().single() as any
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
