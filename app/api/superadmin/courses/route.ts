import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

export async function GET() {
  try {
    const service = createServiceClient()
    const { data, error } = await service
      .from('courses')
      .select('id, name, short_name, code, duration_years, is_active, university_id, universities(id,name,short_name)')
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
    const { name, code, short_name, university_id, duration_years } = body

    if (!name || !university_id) {
      return NextResponse.json({ error: 'name and university_id are required' }, { status: 400 })
    }

    const service = createServiceClient()
    const { data, error } = await service
      .from('courses')
      .insert({
        name,
        code: code || null,
        short_name: short_name || null,
        university_id,
        duration_years: duration_years || null,
        is_active: true,
      })
      .select('id, name, short_name, code, duration_years, is_active, university_id, universities(id,name,short_name)')
      .single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json(data, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
