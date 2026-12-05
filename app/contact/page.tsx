export const metadata = { title: 'Contact Us — CampusDesk', description: 'Get in touch with the CampusDesk team for support, feedback or resource requests.' }
import Link from 'next/link'

const channels = [
  { e: '📧', t: 'Email',       d: 'support@campusdesk.com',              href: 'mailto:support@campusdesk.com' },
  { e: '💬', t: 'Queries',     d: 'Submit a query from your student dashboard and our admin team will respond.', href: '/student/queries/new' },
  { e: '📚', t: 'Resource Request', d: 'Looking for a specific study material? Browse courses and let us know what is missing.', href: '/courses' },
]

const faqs = [
  { q: 'How do I report a broken or incorrect resource?', a: 'Open the resource page and click "Report Issue", or submit a query from your student dashboard under the "Content Request" category.' },
  { q: 'How do I request a new resource?', a: 'Use the query form at /student/queries/new and choose the "Content Request" category. Include the course, semester and subject.' },
  { q: 'I cannot sign in. What should I do?', a: 'Use the "Forgot password?" link on the sign-in page to reset your password, or contact us by email.' },
]

export default function ContactPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ background: 'linear-gradient(135deg,#2563eb,#4f46e5,#7c3aed)', padding: '48px 24px', color: '#fff', textAlign: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.6)', marginBottom: 12 }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none' }}>Home</Link> › Contact
        </div>
        <h1 style={{ fontSize: 36, fontWeight: 900, margin: '0 0 12px' }}>Contact Us</h1>
        <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 15, maxWidth: 520, margin: '0 auto' }}>
          Have a question, found an issue, or want to request a resource? We are here to help.
        </p>
      </div>

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '48px 24px' }}>
        {/* Channels */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16, marginBottom: 40 }}>
          {channels.map(c => (
            <Link key={c.t} href={c.href} style={{ textDecoration: 'none' }}>
              <div style={{ background: '#fff', borderRadius: 16, padding: '24px 28px', border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', height: '100%' }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>{c.e}</div>
                <div style={{ fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>{c.t}</div>
                <div style={{ fontSize: 14, color: '#64748b', lineHeight: 1.5 }}>{c.d}</div>
              </div>
            </Link>
          ))}
        </div>

        {/* FAQ */}
        <h2 style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', marginBottom: 20 }}>Frequently Asked Questions</h2>
        {faqs.map(f => (
          <div key={f.q} style={{ background: '#fff', borderRadius: 14, padding: '20px 24px', marginBottom: 14, border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>{f.q}</div>
            <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.6, margin: 0 }}>{f.a}</p>
          </div>
        ))}

        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <Link href="/privacy" style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>Read our Privacy Policy →</Link>
        </div>
      </div>
    </div>
  )
}
