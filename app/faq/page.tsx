export const metadata = {
  title: 'FAQ — Frequently Asked Questions | CampusDesk',
  description: 'Find answers to common questions about CampusDesk — AKTU study materials, downloads, accounts and more.',
}
import FAQAccordion from './FAQAccordion'
import Link from 'next/link'

const faqs = [
  { q: 'Is CampusDesk completely free?', a: 'Yes! CampusDesk is 100% free for all AKTU students. There are no subscriptions, no paywalls and no hidden charges. All study materials are available at no cost.' },
  { q: 'Which courses does CampusDesk support?', a: 'We support BCA (Bachelor of Computer Applications), B.Tech CSE (Computer Science & Engineering), B.Tech IT (Information Technology), and MCA (Master of Computer Applications). More courses are being added regularly.' },
  { q: 'How do I download notes or PYQs?', a: 'Simply navigate to your course, select your semester, and click on the resource you need. Then click the "Download" button. No login is required to browse or download resources.' },
  { q: 'Do I need to create an account?', a: 'No, you can browse and download resources without an account. Creating an account lets you bookmark resources, track your downloads, and submit queries.' },
  { q: 'How often are new resources added?', a: 'New resources are added regularly by our verified admin team. After upload, each resource goes through a review process before being published to ensure quality.' },
  { q: 'How do I report incorrect or broken content?', a: 'You can use the Contact Us page to report issues, or if you have an account, submit a query from your Student Dashboard. Our team will review and fix it promptly.' },
  { q: 'Can I upload or contribute resources?', a: 'Currently, only authorized administrators can upload resources to maintain quality. If you are interested in contributing as an admin, please contact us through the Contact page.' },
  { q: 'What if I cannot find the resource I need?', a: 'You can submit a Content Request from your Student Dashboard (/student/requests/new) or use the Contact page. Our team will try to add the requested resource as soon as possible.' },
  { q: 'Are the PYQs from previous years only?', a: 'Yes, our PYQ section contains previous year examination question papers from AKTU. We try to maintain papers from the last 10 years for all supported courses and semesters.' },
  { q: 'Is CampusDesk officially affiliated with AKTU?', a: 'No. CampusDesk is an independent student resource platform. It is not officially affiliated with Dr. A.P.J. Abdul Kalam Technical University (AKTU) or any university.' },
  { q: 'Are resources available for all semesters?', a: 'We are continuously adding resources for all semesters. Some semesters may have more resources than others depending on availability and demand.' },
  { q: 'How do I contact CampusDesk?', a: 'You can reach us through the Contact page. We typically respond within 24-48 hours on working days.' },
]

export default function FAQPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ background: 'linear-gradient(135deg,#059669,#0d9488)', padding: '56px 24px', color: '#fff', textAlign: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.7)', marginBottom: 12 }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>Home</Link> › FAQ
        </div>
        <h1 style={{ fontSize: 'clamp(2rem,4vw,3rem)', fontWeight: 900, margin: '0 0 12px' }}>Frequently Asked Questions</h1>
        <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 17, maxWidth: 500, margin: '0 auto' }}>
          Find quick answers to common questions about CampusDesk
        </p>
      </div>

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '48px 24px' }}>
        <FAQAccordion faqs={faqs} />

        <div style={{ marginTop: 48, background: '#fff', borderRadius: 16, padding: 32, textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>🤔</div>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>Still have questions?</h3>
          <p style={{ color: '#64748b', fontSize: 15, marginBottom: 20 }}>Can't find what you're looking for? We're here to help.</p>
          <Link href="/contact" style={{ display: 'inline-block', padding: '12px 28px', background: 'linear-gradient(135deg,#059669,#0d9488)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 15 }}>
            Contact Us →
          </Link>
        </div>
      </div>

      {/* JSON-LD FAQPage schema */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
      }) }} />
    </div>
  )
}
