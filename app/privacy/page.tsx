export const dynamic = 'force-dynamic'
export const metadata = { title: 'Privacy Policy — CampusDeskAKTU', description: 'Privacy policy for CampusDeskAKTU — how we collect and use data.' }
import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'

const fallbackSections = [
  { t: '1. Information We Collect', c: 'When you create an account, we collect your email address and name. When you browse, we may collect usage data such as pages visited and resources downloaded. We do not collect sensitive personal information.' },
  { t: '2. How We Use Your Information', c: 'We use your information to: provide access to study resources, track your downloads and bookmarks, send notifications about your queries and submissions, and improve our platform.' },
  { t: '3. Data Storage', c: 'Your data is stored securely using Supabase (PostgreSQL). We do not sell your personal information to third parties.' },
  { t: '4. Cookies', c: 'We use session cookies to keep you logged in. We do not use tracking cookies for advertising purposes.' },
  { t: '5. Third-Party Services', c: 'We use Supabase for database and authentication, and Vercel for hosting. These services have their own privacy policies.' },
  { t: '6. File Storage', c: 'Uploaded resources are stored on Supabase Storage or Google Drive. Files are accessible to all users of the platform.' },
  { t: '7. Your Rights', c: 'You can request deletion of your account and data by contacting us. You can update your profile information from your dashboard.' },
  { t: '8. Changes to This Policy', c: 'We may update this policy periodically. Continued use of CampusDeskAKTU after changes constitutes acceptance of the updated policy.' },
  { t: '9. Contact Us', c: 'For privacy-related questions, contact us through the Contact page.' },
]

function parseParas(content: any): string[] {
  const text = typeof content === 'string' ? content : (content && typeof content === 'object' ? (content.text || content.content || '') : '')
  return String(text).split(/\n\s*\n+/).map((p: string) => p.trim()).filter(Boolean)
}

async function getSections() {
  try {
    const supabase = createServiceClient()
    const { data } = await supabase
      .from('cms_content')
      .select('title,content,section_key')
      .eq('page_type', 'privacy')
      .eq('is_published', true)
      .order('created_at', { ascending: true }) as any
    return (data || [])
      .filter((r: any) => r.section_key !== 'header')
      .map((r: any) => ({ t: r.title, paras: parseParas(r.content) }))
      .filter((s: any) => s.paras.length > 0)
  } catch { return [] }
}

async function getHeaderText(): Promise<string | null> {
  try {
    const supabase = createServiceClient()
    const { data } = await supabase
      .from('cms_content')
      .select('content')
      .eq('page_type', 'privacy')
      .eq('section_key', 'header')
      .eq('is_published', true)
      .maybeSingle() as any
    const c = data?.content
    const text = typeof c === 'string' ? c : (c && typeof c === 'object' ? (c.text || c.content || c.subtitle || '') : '')
    return text ? String(text) : null
  } catch { return null }
}

export default async function PrivacyPage() {
  const [cmsSections, headerText] = await Promise.all([getSections(), getHeaderText()])
  const sections = cmsSections.length > 0
    ? cmsSections
    : fallbackSections.map(s => ({ t: s.t, paras: [s.c] }))
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ background: 'linear-gradient(135deg,#0f172a,#1e293b)', padding: '48px 24px', color: '#fff', textAlign: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.5)', marginBottom: 12 }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.5)', textDecoration: 'none' }}>Home</Link> › Privacy Policy
        </div>
        <h1 style={{ fontSize: 36, fontWeight: 900, margin: '0 0 12px' }}>Privacy Policy</h1>
        <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 15 }}>{headerText || 'Last updated: December 2026'}</p>
      </div>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '48px 24px' }}>
        {sections.map(s => (
          <div key={s.t} style={{ background: '#fff', borderRadius: 14, padding: '24px 28px', marginBottom: 16, border: '1.5px solid #f1f5f9' }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', marginBottom: 10 }}>{s.t}</h2>
            {s.paras.map((p: string, i: number) => (
              <p key={i} style={{ fontSize: 15, color: '#475569', lineHeight: 1.7, margin: i === 0 ? 0 : '10px 0 0' }}>{p}</p>
            ))}
          </div>
        ))}
        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <Link href="/contact" style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>Contact Us →</Link>
        </div>
      </div>
    </div>
  )
}
