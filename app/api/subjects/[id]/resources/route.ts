export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestResources, manifestToRow } from '@/lib/manifest'

// GET /api/subjects/[id]/resources — all published resources for a subject
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const service: any = createServiceClient()
    const { data, error } = await service
      .from('resources')
      .select('id, title, description, year, download_count, view_count, created_at, resource_types(name, icon, slug), courses(name, code), semesters(semester_number)')
      .eq('subject_id', id)
      .eq('is_published', true)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(200) as any

    if (!error && data) return NextResponse.json({ resources: data })

    // Manifest fallback (DB outage)
    const m = await getManifest()
    const rows = manifestResources(m)
      .filter((r: any) => r.subject_id === id)
      .slice(0, 200)
      .map(manifestToRow)
    return NextResponse.json({ resources: rows })
  } catch {
    return NextResponse.json({ resources: [] })
  }
}
