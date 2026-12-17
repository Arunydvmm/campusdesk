import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Under Maintenance',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default function MaintenancePage() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg,#eff6ff,#f5f3ff)',
      padding: 24,
      fontFamily: 'ui-sans-serif,system-ui,sans-serif',
    }}>
      <div style={{
        maxWidth: 520, width: '100%', textAlign: 'center',
        background: '#fff', borderRadius: 24, padding: '48px 40px',
        border: '1.5px solid #e0e7ff',
        boxShadow: '0 20px 60px rgba(79,70,229,0.12)',
      }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>🚧</div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: '0 0 12px' }}>
          We&apos;ll be right back
        </h1>
        <p style={{ color: '#64748b', fontSize: 15, lineHeight: 1.7, margin: '0 0 8px' }}>
          CampusDeskAKTU is currently under scheduled maintenance. We&apos;re making things better for you —
          please check back soon.
        </p>
        <p style={{ color: '#94a3b8', fontSize: 13, margin: '0 0 28px' }}>
          Your downloads and study materials are safe. Thank you for your patience! 🙏
        </p>
        <Link
          href="/"
          style={{
            display: 'inline-block', padding: '12px 28px',
            background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff',
            fontWeight: 700, fontSize: 15, borderRadius: 10, textDecoration: 'none',
          }}
        >
          Try again
        </Link>
      </div>
    </div>
  )
}
