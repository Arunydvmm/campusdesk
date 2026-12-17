export const dynamic = 'force-dynamic'
export const metadata = { title: 'Contact Us — CampusDeskAKTU', description: 'Get in touch with the CampusDeskAKTU team for support, feedback or resource requests.' }
import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'

const defaultChannels = [
  { e: '📧', t: 'Email',            d: 'support@campusdeskaktu.com',              href: 'mailto:support@campusdeskaktu.com' },
  { e: '💬', t: 'Queries',          d: 'Submit a query from your student dashboard and our admin team will respond.', href: '/student/queries/new' },
  { e: '📚', t: 'Resource Request', d: 'Looking for a specific study material? Browse courses and let us know what is missing.', href: '/courses' },
]

const fallbackFaqs = [
  { q: 'How do I report a broken or incorrect resource?', a: 'Open the resource page and click "Report Issue", or submit a query from your student dashboard under the "Content Request" category.' },
  { q: 'How do I request a new resource?', a: 'Use the query form at /student/queries/new and choose the "Content Request" category. Include the course, semester and subject.' },
  { q: 'I cannot sign in. What should I do?', a: 'Use the "Forgot password?" link on the sign-in page to reset your password, or contact us by email.' },
]

const defaultSubtitle = 'Have a question, found an issue, or want to request a resource? We are here to help.'

function textOf(content: any): string {
  if (content == null) return ''
  if (typeof content === 'string') return content
  if (typeof content === 'object') return String(content.text || content.content || content.subtitle || '')
  return ''
}

function parseChannels(content: any): { e: string; t: string; d: string; href: string }[] | null {
  try {
    const raw = typeof content === 'string' ? JSON.parse(content) : content
    const arr = Array.isArray(raw) ? raw : raw?.channels
    if (!Array.isArray(arr) || arr.length === 0) return null
    const items = arr
      .map((c: any) => ({
        e:    String(c.emoji || c.e || '📄'),
        t:    String(c.title || c.t || 'Link'),
        d:    String(c.description || c.d || ''),
        href: String(c.href || c.url || '#'),
      }))
      .filter(c => c.t)
    return items.length ? items : null
  } catch { return null }
}

function parseFaqItems(content: any): { q: string; a: string }[] {
  const text = textOf(content)
  return text
    .split(/\n\s*\n+/)
    .map((block: string) => {
      const lines = block.split('\n').map((l: string) => l.trim()).filter(Boolean)
      if (lines.length === 0) return null
      return { q: lines[0].replace(/^(Q[:.]?|Question[:.]?)\s*/i, ''), a: lines.slice(1).join(' ') }
    })
    .filter((item: any): item is { q: string; a: string } => !!item && !!item.q)
}

async function getSection(sectionKey: string) {
  try {
    const supabase = createServiceClient()
    const { data } = await supabase
      .from('cms_content')
      .select('content')
      .eq('page_type', 'contact')
      .eq('section_key', sectionKey)
      .eq('is_published', true)
      .maybeSingle() as any
    return data?.content ?? null
  } catch { return null }
}

export default async function ContactPage() {
  const [headerContent, channelsContent, faqContent] = await Promise.all([
    getSection('header'),
    getSection('channels'),
    getSection('faq'),
  ])

  const subtitle = textOf(headerContent) || defaultSubtitle
  const channels = parseChannels(channelsContent) || defaultChannels
  const cmsFaqs = parseFaqItems(faqContent)
  const faqs = cmsFaqs.length > 0 ? cmsFaqs : fallbackFaqs

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ background: 'linear-gradient(135deg,#2563eb,#4f46e5,#7c3aed)', padding: '48px 24px', color: '#fff', textAlign: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.6)', marginBottom: 12 }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none' }}>Home</Link> › Contact
        </div>
        <h1 style={{ fontSize: 36, fontWeight: 900, margin: '0 0 12px' }}>Contact Us</h1>
        <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 15, maxWidth: 520, margin: '0 auto' }}>
          {subtitle}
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
