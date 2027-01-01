import Link from 'next/link'

export default function NotFound() {
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#eff6ff,#eef2ff,#f5f3ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ maxWidth: 560, width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: 80, marginBottom: 20 }}>🔍</div>
        <h1 style={{ fontSize: 'clamp(2rem,5vw,3rem)', fontWeight: 900, color: '#0f172a', marginBottom: 12 }}>Page Not Found</h1>
        <p style={{ fontSize: 17, color: '#64748b', lineHeight: 1.6, marginBottom: 32 }}>
          The page you're looking for doesn't exist or has been moved.
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 36 }}>
          <Link href="/" style={{ padding: '12px 24px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 15 }}>🏠 Go Home</Link>
          <Link href="/courses" style={{ padding: '12px 24px', background: '#fff', color: '#374151', borderRadius: 10, fontWeight: 600, textDecoration: 'none', fontSize: 15, border: '1.5px solid #e2e8f0' }}>📚 Browse Courses</Link>
          <Link href="/notes" style={{ padding: '12px 24px', background: '#fff', color: '#374151', borderRadius: 10, fontWeight: 600, textDecoration: 'none', fontSize: 15, border: '1.5px solid #e2e8f0' }}>📝 Notes</Link>
        </div>

        <div style={{ background: '#fff', borderRadius: 14, padding: '20px 24px', border: '1.5px solid #f1f5f9' }}>
          <p style={{ color: '#64748b', fontSize: 14, marginBottom: 12 }}>
            Looking for specific study material that doesn't exist yet?
          </p>
          <Link href="/student/requests/new" style={{ color: '#6366f1', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
            📥 Request this content →
          </Link>
        </div>
      </div>
    </div>
  )
}
