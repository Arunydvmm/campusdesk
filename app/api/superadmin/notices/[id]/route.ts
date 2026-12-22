export const dynamic = 'force-dynamic'

import { NextResponse, after } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'
import { noticeSlugify as slugify } from '@/lib/notice-slug'
import { notifyNewNotice } from '@/lib/push'

const CATEGORIES = ['notice', 'exam', 'results', 'scholarship'] as const

// PUT /api/superadmin/notices/[id] — update a notice
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!(profile && (profile.role === 'super_admin' || profile.role === 'admin'))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { id } = await params
    const body = await request.json()

    const updates: any = { updated_at: new Date().toISOString() }
    if (body.title !== undefined) updates.title = String(body.title).trim().slice(0, 200)
    if (body.category !== undefined && CATEGORIES.includes(body.category)) updates.category = body.category
    if (body.excerpt !== undefined) updates.excerpt = String(body.excerpt).trim().slice(0, 500) || null
    if (body.content_html !== undefined) updates.content_html = String(body.content_html).slice(0, 200000)
    let justPublished = false
    if (body.is_published !== undefined) {
      updates.is_published = !!body.is_published
      if (body.is_published) {
        // stamp publish time only if not already published — fetch current state
        const service0: any = createServiceClient()
        const { data: cur } = await service0.from('notices').select('published_at, is_published').eq('id', id).maybeSingle() as any
        updates.published_at = cur?.published_at || new Date().toISOString()
        justPublished = !cur?.is_published
      }
    }

    const service: any = createServiceClient()

    // Regenerate a short slug from the title when requested
    if (body.regen_slug === true) {
      const { data: cur } = await service.from('notices').select('title').eq('id', id).maybeSingle() as any
      const titleForSlug = updates.title || cur?.title || 'notice'
      let slug = slugify(titleForSlug)
      const { data: clash } = await service.from('notices').select('id').eq('slug', slug).neq('id', id).maybeSingle() as any
      if (clash) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`
      updates.slug = slug
    }

    const { error } = await service.from('notices').update(updates).eq('id', id) as any
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Updated notice: ${updates.title || id}`,
      category: 'content', resourceId: id, resourceType: 'notice',
      newValue: updates,
    })

    // Push notification when a draft notice gets published
    if (justPublished) {
      const { data: n } = await service.from('notices')
        .select('title, slug, excerpt, category').eq('id', id).maybeSingle() as any
      if (n?.slug) {
        after(() => notifyNewNotice(n).catch(() => {}))
      }
    }

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 })
  }
}

// DELETE /api/superadmin/notices/[id]
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!(profile && (profile.role === 'super_admin' || profile.role === 'admin'))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { id } = await params
    const service: any = createServiceClient()
    const { error } = await service.from('notices').delete().eq('id', id) as any
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Deleted notice: ${id}`,
      category: 'content', resourceId: id, resourceType: 'notice',
    })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 })
  }
}
