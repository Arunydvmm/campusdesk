export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import CMSPageClient from './CMSPageClient'

export default async function CMSPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in as Super Admin</a></div>
  }

  let pages: any[] = []
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('cms_content')
      .select('id, page_type, section_key, title, is_published, updated_at, content')
      .order('page_type', { ascending: true }) as any
    pages = data || []
  } catch {}

  return <CMSPageClient pages={pages} />
}
