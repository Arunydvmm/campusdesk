export const metadata = { title: 'Terms of Service — CampusDesk', description: 'Terms of service for using CampusDesk study resources.' }
import Link from 'next/link'

const sections = [
  { t: '1. Acceptance of Terms', c: 'By accessing or using CampusDesk, you agree to be bound by these Terms of Service. If you do not agree, please do not use the platform.' },
  { t: '2. About CampusDesk', c: 'CampusDesk is a free academic resource platform for students. It provides study materials including notes, previous year questions, syllabus documents and solved papers for various courses.' },
  { t: '3. Free Access', c: 'All resources on CampusDesk are provided free of charge. We may change, suspend or discontinue any part of the service at any time without notice.' },
  { t: '4. User Accounts', c: 'You are responsible for maintaining the confidentiality of your account credentials and for all activity under your account. You must provide accurate information when creating an account.' },
  { t: '5. Acceptable Use', c: 'You agree not to: misuse the service, attempt to gain unauthorized access, upload malicious content, scrape or bulk-download resources for redistribution, or use the platform for any unlawful purpose.' },
  { t: '6. Content & Intellectual Property', c: 'Study materials are uploaded by administrators and contributors. CampusDesk is not affiliated with Dr. A.P.J. Abdul Kalam Technical University (AKTU) or any other institution. All trademarks belong to their respective owners. If you believe content infringes your rights, contact us and we will review and remove it.' },
  { t: '7. Disclaimer', c: 'Resources are provided "as is" for educational purposes. While we strive for accuracy, we do not guarantee that all materials are complete, correct or up to date. Always verify important information with official sources.' },
  { t: '8. Limitation of Liability', c: 'CampusDesk shall not be liable for any indirect, incidental or consequential damages arising from your use of the platform or reliance on its content.' },
  { t: '9. Changes to Terms', c: 'We may update these terms from time to time. Continued use of CampusDesk after changes constitutes acceptance of the updated terms.' },
  { t: '10. Contact', c: 'For questions about these terms, please visit our Contact page.' },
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
        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <Link href="/contact" style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>Contact Us →</Link>
        </div>
      </div>
    </div>
  )
}
