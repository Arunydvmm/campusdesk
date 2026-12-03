import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const service = createServiceClient()

    // Fetch current resource to verify ownership + status
    const { data: resource, error: fetchErr } = await service
      .from('resources')
      .select('id, uploaded_by, status')
      .eq('id', id)
      .single() as any

    if (fetchErr || !resource) {
      return NextResponse.json({ error: 'Resource not found' }, { status: 404 })
    }

    if (resource.uploaded_by !== profile.id && profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'You do not own this resource' }, { status: 403 })
    }

    if (resource.status === 'approved' || resource.status === 'published') {
      return NextResponse.json({ error: 'Cannot edit approved or published resources' }, { status: 400 })
    }

    const body = await request.json()
    const { title, description, year, tags, resource_type_id, subject_id } = body

    const updateData: Record<string, any> = { status: 'pending' }
    if (title !== undefined) updateData.title = title
    if (description !== undefined) updateData.description = description
    if (year !== undefined) updateData.year = year
    if (tags !== undefined) updateData.tags = tags
    if (resource_type_id !== undefined) updateData.resource_type_id = resource_type_id
    if (subject_id !== undefined) updateData.subject_id = subject_id

    const { data, error } = await service
      .from('resources')
      .update(updateData)
      .eq('id', id)
      .select('id, title, description, year, tags, status, resource_type_id, subject_id')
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
    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const service = createServiceClient()

    // Fetch current resource to verify ownership + status + file_path
    const { data: resource, error: fetchErr } = await service
      .from('resources')
      .select('id, uploaded_by, status, file_path')
      .eq('id', id)
      .single() as any

    if (fetchErr || !resource) {
      return NextResponse.json({ error: 'Resource not found' }, { status: 404 })
    }

    if (resource.uploaded_by !== profile.id && profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'You do not own this resource' }, { status: 403 })
    }

    if (resource.status !== 'pending' && resource.status !== 'rejected') {
      return NextResponse.json({ error: 'Can only delete pending or rejected resources' }, { status: 400 })
    }

    // Delete from storage if file_path exists
    if (resource.file_path) {
      try {
        await service.storage.from('resources').remove([resource.file_path])
      } catch {}
    }

    const { error } = await service
      .from('resources')
      .delete()
      .eq('id', id) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
