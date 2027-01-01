export const metadata = { title: 'Terms of Service — CampusDesk', description: 'Terms of service for using CampusDesk platform.' }
import Link from 'next/link'

const sections = [
  { t: '1. Acceptance of Terms', c: 'By using CampusDesk, you agree to these terms. If you do not agree, please do not use the platform.' },
  { t: '2. Use of Service', c: 'CampusDesk is intended for educational purposes only. You may browse, download and use study materials for personal academic use. Commercial use, redistribution or resale of resources is prohibited.' },
  { t: '3. User Accounts', c: 'You are responsible for maintaining the confidentiality of your account. You must not share your login credentials. CampusDesk reserves the right to suspend accounts that violate these terms.' },
  { t: '4. Content', c: 'Resources on CampusDesk are uploaded by administrators and reviewed before publishing. CampusDesk does not guarantee the accuracy or completeness of any resource. Always verify information with official university sources.' },
  { t: '5. Intellectual Property', c: 'Content uploaded to CampusDesk remains the property of its original creators. CampusDesk does not claim ownership of educational materials shared on the platform.' },
  { t: '6. Disclaimer', c: 'CampusDesk is an independent platform and is not officially affiliated with AKTU or any university. The platform is provided "as is" without warranties of any kind.' },
  { t: '7. Limitation of Liability', c: 'CampusDesk shall not be liable for any damages arising from the use or inability to use the platform or its resources.' },
  { t: '8. Changes to Terms', c: 'We may update these terms periodically. Continued use of CampusDesk constitutes acceptance of the updated terms.' },
  { t: '9. Governing Law', c: 'These terms are governed by the laws of India.' },
]

export default function TermsPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ background: 'linear-gradient(135deg,#0f172a,#1e293b)', padding: '48px 24px', color: '#fff', textAlign: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.5)', marginBottom: 12 }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.5)', textDecoration: 'none' }}>Home</Link> › Terms of Service
        </div>
        <h1 style={{ fontSize: 36, fontWeight: 900, margin: '0 0 12px' }}>Terms of Service</h1>
        <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 15 }}>Last updated: December 2026</p>
      </div>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '48px 24px' }}>
        {sections.map(s => (
          <div key={s.t} style={{ background: '#fff', borderRadius: 14, padding: '24px 28px', marginBottom: 16, border: '1.5px solid #f1f5f9' }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', marginBottom: 10 }}>{s.t}</h2>
            <p style={{ fontSize: 15, color: '#475569', lineHeight: 1.7, margin: 0 }}>{s.c}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
