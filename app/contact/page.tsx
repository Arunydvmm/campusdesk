export const metadata = {
  title: 'Contact Us — CampusDesk',
  description: 'Get in touch with CampusDesk. Report issues, request resources or ask questions.',
}
import ContactForm from './ContactForm'
import Link from 'next/link'

export default function ContactPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ background: 'linear-gradient(135deg,#2563eb,#4f46e5)', padding: '56px 24px', color: '#fff', textAlign: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.7)', marginBottom: 12 }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>Home</Link> › Contact
        </div>
        <h1 style={{ fontSize: 'clamp(2rem,4vw,3rem)', fontWeight: 900, margin: '0 0 12px' }}>Contact Us</h1>
        <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 17 }}>We typically respond within 24 hours</p>
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '48px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 32 }}>
        {/* Info */}
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginBottom: 20 }}>Get In Touch</h2>
          {[
            { e: '✉️', t: 'Email', d: 'Send us a message using the form and we will reply to your registered email.' },
            { e: '⏰', t: 'Response Time', d: 'We typically respond within 24-48 hours on working days.' },
            { e: '📋', t: 'Report Issue', d: 'Found a broken link or incorrect content? Let us know.' },
            { e: '📥', t: 'Request Resources', d: 'Can\'t find what you need? Submit a content request.' },
          ].map(i => (
            <div key={i.t} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 20 }}>
              <span style={{ fontSize: 24, flexShrink: 0 }}>{i.e}</span>
              <div>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{i.t}</div>
                <div style={{ fontSize: 14, color: '#64748b', marginTop: 2, lineHeight: 1.5 }}>{i.d}</div>
              </div>
            </div>
          ))}
          <div style={{ marginTop: 24, padding: '16px 20px', background: '#eff6ff', borderRadius: 12, fontSize: 14, color: '#2563eb' }}>
            💡 For resource requests, you can also use the <Link href="/student/requests/new" style={{ color: '#2563eb', fontWeight: 700 }}>Request Content</Link> form after signing in.
          </div>
        </div>

        {/* Form */}
        <ContactForm />
      </div>
    </div>
  )
}
