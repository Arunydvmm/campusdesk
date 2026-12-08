import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions } from '@/lib/permissions'

const MAX_CHUNK = 4 * 1024 * 1024 // stay under Vercel's ~4.5MB body limit

// POST /api/upload/chunk?uploadId=..&index=..&total=..
// Receives one raw binary chunk and stages it in Supabase Storage.
// Chunks are reassembled by /api/upload/chunked and deleted afterwards.
export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (profile.role !== 'super_admin') {
      const perms = await getAdminPermissions(profile.id)
      if (!perms.includes('upload_resources')) {
        return NextResponse.json({ error: 'You need the upload_resources permission' }, { status: 403 })
      }
    }

    const url = new URL(request.url)
    const uploadId = url.searchParams.get('uploadId') || ''
    const index = Number(url.searchParams.get('index'))
    const total = Number(url.searchParams.get('total'))

    if (!/^[a-zA-Z0-9-]{8,64}$/.test(uploadId)) {
      return NextResponse.json({ error: 'Invalid uploadId' }, { status: 400 })
    }
    if (!Number.isInteger(index) || index < 0 || index >= 1000 ||
        !Number.isInteger(total) || total < 1 || total > 1000 || index >= total) {
      return NextResponse.json({ error: 'Invalid chunk coordinates' }, { status: 400 })
    }

    const buf = Buffer.from(await request.arrayBuffer())
    if (buf.length === 0 || buf.length > MAX_CHUNK) {
      return NextResponse.json({ error: 'Invalid chunk size' }, { status: 400 })
    }

    const service = createServiceClient()
    const path = `.chunks/${uploadId}/${String(index).padStart(5, '0')}`
    const { error } = await service.storage
      .from('resources')
      .upload(path, buf, { contentType: 'application/octet-stream', upsert: true }) as any

    if (error) {
      return NextResponse.json({ error: 'Failed to store chunk: ' + error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Chunk upload failed' }, { status: 500 })
  }
}
