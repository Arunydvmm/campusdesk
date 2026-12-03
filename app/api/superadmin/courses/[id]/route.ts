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
    const { name, code, short_name, university_id, duration_years, is_active } = body

    const service = createServiceClient()
    const updateData: Record<string, any> = {}

    if (name !== undefined) updateData.name = name
    if (code !== undefined) updateData.code = code
    if (short_name !== undefined) updateData.short_name = short_name
    if (university_id !== undefined) updateData.university_id = university_id
    if (duration_years !== undefined) updateData.duration_years = duration_years
    if (is_active !== undefined) updateData.is_active = is_active

    const { data, error } = await service
      .from('courses')
      .update(updateData)
      .eq('id', id)
      .select('id, name, short_name, code, duration_years, is_active, university_id, universities(id,name,short_name)')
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
      .from('courses')
      .update({ is_active: false })
      .eq('id', id) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
