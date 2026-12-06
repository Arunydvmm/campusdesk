import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { isDriveConfigured, uploadResourceFile } from '@/lib/services/google-drive'
import { storageBackend } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

async function requireSuperAdmin() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') return null
  return profile
}

// GET — list resources still stored in Supabase (migration candidates)
export async function GET() {
  try {
    const profile = await requireSuperAdmin()
    if (!profile) return NextResponse.json({ error: 'Super admin access required' }, { status: 403 })

    const service = createServiceClient()
    const { data, error } = await service
      .from('resources')
      .select('id, title, file_url, storage_backend, file_size, created_at')
      .order('created_at', { ascending: false }) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const items = (data || []).filter((r: any) => storageBackend(r.storage_backend, r.file_url) === 'supabase')
    return NextResponse.json({ items, driveConfigured: isDriveConfigured() })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST { resourceId } — move one resource's file from Supabase Storage to Google Drive
export async function POST(request: Request) {
  try {
    const profile = await requireSuperAdmin()
    if (!profile) return NextResponse.json({ error: 'Super admin access required' }, { status: 403 })
    if (!isDriveConfigured()) {
      return NextResponse.json({ error: 'Google Drive is not configured' }, { status: 400 })
    }

    const { resourceId } = await request.json()
    if (!resourceId) return NextResponse.json({ error: 'resourceId is required' }, { status: 400 })

    const service = createServiceClient()
    const { data: resource } = await service
      .from('resources')
      .select('id, title, file_url, storage_backend')
      .eq('id', resourceId)
      .single() as any

    if (!resource) return NextResponse.json({ error: 'Resource not found' }, { status: 404 })
    if (storageBackend(resource.storage_backend, resource.file_url) !== 'supabase') {
      return NextResponse.json({ error: 'Resource is not stored in Supabase' }, { status: 400 })
    }

    // Download the file from the public Supabase URL
    const res = await fetch(resource.file_url)
    if (!res.ok) return NextResponse.json({ error: `Download failed: HTTP ${res.status}` }, { status: 502 })
    const buffer = Buffer.from(await res.arrayBuffer())
    if (buffer.slice(0, 5).toString('latin1') !== '%PDF-') {
      return NextResponse.json({ error: 'Stored file is not a valid PDF — skipped' }, { status: 400 })
    }

    // Upload to Drive
    const safeName = `${Date.now()}_${(resource.title || 'resource').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)}.pdf`
    const { fileId, fileUrl } = await uploadResourceFile({ fileName: safeName, fileBuffer: buffer })

    // Point the resource at Drive
    const { error: updateErr } = await service
      .from('resources')
      .update({ file_url: fileUrl, storage_backend: 'drive', updated_at: new Date().toISOString() })
      .eq('id', resourceId) as any

    if (updateErr) {
      // Roll back the orphaned Drive file
      try {
        const { deleteFile } = await import('@/lib/services/google-drive')
        await deleteFile(fileId)
      } catch {}
      return NextResponse.json({ error: updateErr.message }, { status: 500 })
    }

    // Best-effort cleanup of the old Supabase object
    if (resource.file_url?.includes('/storage/v1/object/public/resources/')) {
      try {
        const path = decodeURIComponent(resource.file_url.split('/storage/v1/object/public/resources/')[1])
        if (path) await service.storage.from('resources').remove([path])
      } catch {}
    }

    return NextResponse.json({ success: true, resourceId, fileUrl })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Migration failed' }, { status: 500 })
  }
}
