export const dynamic = 'force-dynamic'

import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import AdsClient from './AdsClient'

export default async function SuperAdminAdsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1200, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <AdsClient />
    </div>
  )
}
