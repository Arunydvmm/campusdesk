export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

export async function GET() {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const service = createServiceClient()
    const { data, error } = await service
      .from('academic_imports')
      .select('id, filename, mode, status, total_rows, created_rows, updated_rows, skipped_rows, failed_rows, created_at, reverted_at, imported_by, profiles(id, full_name, email)')
      .order('created_at', { ascending: false })
      .limit(20) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data || [])
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
