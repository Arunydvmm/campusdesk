export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

// POST /api/superadmin/academic-structure/revert { importId }
// Undoes an import: deletes created entities, restores pre-update values.
export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { importId } = await request.json()
    if (!importId) return NextResponse.json({ error: 'importId required' }, { status: 400 })

    const service: any = createServiceClient()

    const { data: importRecord } = await service
      .from('academic_imports')
      .select('id, reverted_at')
      .eq('id', importId)
      .maybeSingle() as any

    if (!importRecord) return NextResponse.json({ error: 'Import not found' }, { status: 404 })
    if (importRecord.reverted_at) {
      return NextResponse.json({ error: 'This import has already been reverted' }, { status: 400 })
    }

    const { data: logs } = await service
      .from('academic_import_logs')
      .select('id, action, entity_type, entity_id, previous_values')
      .eq('import_id', importId)
      .not('entity_id', 'is', null) as any

    const rows = logs || []
    // Children before parents: subjects → semesters → courses
    const typeOrder: Record<string, number> = { subject: 0, semester: 1, course: 2 }
    rows.sort((a: any, b: any) => (typeOrder[a.entity_type] ?? 9) - (typeOrder[b.entity_type] ?? 9))

    let deleted = 0
    let restored = 0
    let skipped = 0
    const details: string[] = []

    for (const log of rows) {
      const id = log.entity_id
      try {
        if (log.action === 'create') {
          if (log.entity_type === 'subject') {
            const { error } = await service.from('subjects').delete().eq('id', id) as any
            if (error) throw error
            deleted++
            details.push(`Deleted subject ${id}`)
          } else if (log.entity_type === 'semester') {
            // Only delete if no subjects remain in it
            const { count } = await service
              .from('subjects')
              .select('id', { count: 'exact', head: true })
              .eq('semester_id', id) as any
            if ((count || 0) === 0) {
              const { error } = await service.from('semesters').delete().eq('id', id) as any
              if (error) throw error
              deleted++
              details.push(`Deleted semester ${id}`)
            } else {
              skipped++
              details.push(`Kept semester ${id} — still has subjects`)
            }
          } else if (log.entity_type === 'course') {
            // Only delete if no semesters remain
            const { count } = await service
              .from('semesters')
              .select('id', { count: 'exact', head: true })
              .eq('course_id', id) as any
            if ((count || 0) === 0) {
              const { error } = await service.from('courses').delete().eq('id', id) as any
              if (error) throw error
              deleted++
              details.push(`Deleted course ${id}`)
            } else {
              skipped++
              details.push(`Kept course ${id} — still has semesters`)
            }
          }
        } else if (log.action === 'update' && log.entity_type === 'subject' && log.previous_values) {
          const prev = log.previous_values as any
          const patch: any = {}
          if ('name' in prev) patch.name = prev.name
          if ('credits' in prev) patch.credits = prev.credits
          if ('description' in prev) patch.description = prev.description
          const { error } = await service.from('subjects').update(patch).eq('id', id) as any
          if (error) throw error
          restored++
          details.push(`Restored subject ${id}`)
        }
      } catch (e: any) {
        skipped++
        details.push(`Skipped ${log.entity_type} ${id}: ${e?.message || 'error'}`)
      }
    }

    await service
      .from('academic_imports')
      .update({ reverted_at: new Date().toISOString(), reverted_by: profile.id })
      .eq('id', importId) as any

    return NextResponse.json({ success: true, deleted, restored, skipped, details })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
