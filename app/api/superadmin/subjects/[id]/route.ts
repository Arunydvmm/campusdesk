import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const body = await request.json()
    const { name, code, credits, description, course_id, semester_id, is_active } = body

    const service = createServiceClient()
    const updateData: Record<string, any> = {}

    if (name !== undefined) updateData.name = name
    if (code !== undefined) updateData.code = code
    if (credits !== undefined) updateData.credits = credits
    if (description !== undefined) updateData.description = description
    if (semester_id !== undefined) updateData.semester_id = semester_id
    if (is_active !== undefined) updateData.is_active = is_active

    // If course_id is changing, re-derive university_id
    if (course_id !== undefined) {
      updateData.course_id = course_id
      const { data: courseData, error: courseErr } = await service
        .from('courses')
        .select('university_id')
        .eq('id', course_id)
        .single() as any
      if (courseErr || !courseData) {
        return NextResponse.json({ error: 'Course not found' }, { status: 400 })
      }
      updateData.university_id = courseData.university_id
    }

    const { data, error } = await service
      .from('subjects')
      .update(updateData)
      .eq('id', id)
      .select('id, name, code, credits, is_active, description, university_id, course_id, semester_id, universities(id,name,short_name), courses(id,name,code), semesters(id,name,semester_number)')
      .single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const service = createServiceClient()

    const { error } = await service
      .from('subjects')
      .update({ is_active: false })
      .eq('id', id) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
