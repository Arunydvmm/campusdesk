export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import CMSEditForm from './CMSEditForm'

export default async function CMSEditPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  const { id } = await params

  let content: any = null
  try {
    const service = createServiceClient()
    const { data } = await service.from('cms_content').select('*').eq('id', id).single() as any
    content = data
  } catch {}

  if (!content) {
    return (
      <div style={{ padding: 40, textAlign: 'center', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>❌</div>
        <h2 style={{ color: '#0f172a' }}>Content not found</h2>
        <Link href="/superadmin/cms" style={{ color: '#7c3aed', fontWeight: 700, textDecoration: 'none' }}>← Back to CMS</Link>
      </div>
    )
  }

  return (
    <div style={{ padding: '32px 24px', maxWidth: 800, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin/cms" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← CMS</Link>
      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>📝 Edit Content</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>{content.page_type} · {content.section_key}</p>
      </div>
      <CMSEditForm content={content} />
    </div>
  )
}
