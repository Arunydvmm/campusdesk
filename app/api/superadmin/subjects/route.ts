import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

export async function GET() {
  try {
    const service = createServiceClient()
    const { data, error } = await service
      .from('subjects')
      .select('id, name, code, credits, is_active, description, university_id, course_id, semester_id, universities(id,name,short_name), courses(id,name,code), semesters(id,name,semester_number)')
      .order('name') as any
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json(data || [])
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { name, code, credits, description, course_id, semester_id, is_active } = body

    if (!name || !course_id || !semester_id) {
      return NextResponse.json({ error: 'name, course_id and semester_id are required' }, { status: 400 })
    }

    const service = createServiceClient()

    // Derive university_id from course
    const { data: courseData, error: courseErr } = await service
      .from('courses')
      .select('university_id')
      .eq('id', course_id)
      .single() as any
    if (courseErr || !courseData) {
      return NextResponse.json({ error: 'Course not found' }, { status: 400 })
    }

    const { data, error } = await service
      .from('subjects')
      .insert({
        name,
        code: code || null,
        credits: credits || null,
        description: description || null,
        course_id,
        semester_id,
        university_id: courseData.university_id,
        is_active: is_active !== undefined ? is_active : true,
      })
      .select('id, name, code, credits, is_active, description, university_id, course_id, semester_id, universities(id,name,short_name), courses(id,name,code), semesters(id,name,semester_number)')
      .single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json(data, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
