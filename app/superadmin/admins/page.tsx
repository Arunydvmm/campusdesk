export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import AdminsClient from './AdminsClient'

export default async function AdminsPage() {
  const profile = await getUserProfile() as any

  if (!profile || profile.role !== 'super_admin') {
    return (
      <div style={{ padding: 40, textAlign: 'center', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        <div style={{ fontSize: 48 }}>🔒</div>
        <h2 style={{ color: '#0f172a', margin: '12px 0' }}>Super Admin access required</h2>
        <a href="/superadmin-login" style={{ color: '#7c3aed', fontWeight: 700, textDecoration: 'none' }}>Sign in →</a>
      </div>
    )
  }

  let admins: any[] = []
  try {
    // Use service role to bypass RLS
    const service = createServiceClient()
    const { data } = await service
      .from('profiles')
      .select('id, email, full_name, is_active, created_at')
      .eq('role', 'admin')
      .order('created_at', { ascending: false }) as any
    admins = data || []
  } catch (e: any) {
    console.error('Failed to load admins:', e.message)
  }

  return <AdminsClient admins={admins} />
}
