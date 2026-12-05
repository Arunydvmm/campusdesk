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

    if (admins.length > 0) {
      const ids = admins.map((a: any) => a.id)

      // Login history for these admins
      const { data: logins } = await service
        .from('login_history')
        .select('user_id, email, success, logged_in_at')
        .in('user_id', ids)
        .order('logged_in_at', { ascending: false })
        .limit(1000) as any

      // Activity logs for these admins
      const { data: activities } = await service
        .from('activity_logs')
        .select('admin_id, created_at')
        .in('admin_id', ids)
        .order('created_at', { ascending: false })
        .limit(1000) as any

      const loginStats: Record<string, { lastLogin: string | null; logins: number; failed: number }> = {}
      for (const l of logins || []) {
        const s = loginStats[l.user_id] || { lastLogin: null, logins: 0, failed: 0 }
        if (l.success) {
          s.logins++
          if (!s.lastLogin) s.lastLogin = l.logged_in_at
        } else {
          s.failed++
        }
        loginStats[l.user_id] = s
      }

      const activityStats: Record<string, string> = {}
      for (const a of activities || []) {
        if (!activityStats[a.admin_id]) activityStats[a.admin_id] = a.created_at
      }

      admins = admins.map((a: any) => ({
        ...a,
        last_login:    loginStats[a.id]?.lastLogin || null,
        login_count:   loginStats[a.id]?.logins || 0,
        failed_logins: loginStats[a.id]?.failed || 0,
        last_activity: activityStats[a.id] || null,
      }))
    }
  } catch (e: any) {
    console.error('Failed to load admins:', e.message)
  }

  return <AdminsClient admins={admins} />
}
