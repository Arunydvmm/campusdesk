import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'

// GET — direct redirect to file (no auth required for public resources)
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const service = createServiceClient()

    const { data: resource } = await service
      .from('resources')
      .select('id, file_url, title, is_published, status, download_count')
      .eq('id', id)
      .single() as any

    if (!resource) {
      return new NextResponse('Resource not found', { status: 404 })
    }

    // Allow download if published/approved OR if file_url exists
    if (!resource.file_url || resource.file_url.startsWith('pending-')) {
      return new NextResponse('File not available yet', { status: 404 })
    }

    // Track download (non-blocking, best effort)
    try {
      const session = await getSession()
      if (session?.user?.id) {
        await service.from('downloads').insert({
          resource_id: id,
          user_id: session.user.id
        }) as any
      }
      // Increment download count
      await service.from('resources')
        .update({ download_count: (resource.download_count || 0) + 1 })
        .eq('id', id) as any
    } catch {}

    // Redirect directly to the file URL
    return NextResponse.redirect(resource.file_url)
  } catch (e: any) {
    return new NextResponse('Download failed: ' + e.message, { status: 500 })
  }
}

// POST — same as GET (for backwards compatibility)
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return GET(request, { params })
}
