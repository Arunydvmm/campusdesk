import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

const DEFAULT_CONTENT = [
  {
    page_type: 'home',
    section_key: 'hero',
    title: 'Hero Section',
    content: JSON.stringify({
      heading: 'Study Smarter, Score Higher',
      subheading: 'Access thousands of notes, PYQs, solved papers and syllabus — all free for every AKTU student.',
      cta_primary: 'Browse Notes',
      cta_secondary: 'Join Free Today',
    }),
    is_published: true,
  },
  {
    page_type: 'home',
    section_key: 'stats',
    title: 'Platform Statistics',
    content: JSON.stringify({
      students: '5,000+',
      resources: '1,200+',
      downloads: '50,000+',
      success_rate: '98%',
    }),
    is_published: true,
  },
  {
    page_type: 'home',
    section_key: 'features',
    title: 'Features Section',
    content: JSON.stringify([
      { title: 'Verified Content', desc: 'Every resource reviewed by educators before publishing.' },
      { title: 'Instant Download', desc: 'Find and download PDFs in one click.' },
      { title: 'All Subjects', desc: 'BCA, B.Tech CSE, B.Tech IT, MCA — every semester covered.' },
      { title: '10 Years PYQs', desc: 'Practice with a decade of previous year questions.' },
      { title: 'Growing Community', desc: 'Join 5000+ students.' },
      { title: '100% Free', desc: 'No subscriptions, no paywalls.' },
    ]),
    is_published: true,
  },
  {
    page_type: 'home',
    section_key: 'faq',
    title: 'Frequently Asked Questions',
    content: [
      'Is CampusDesk free?\nYes, completely free for all AKTU students. No subscriptions or paywalls.',
      'How do I download resources?\nOpen any resource page and click the Download button. No sign-up needed to browse.',
      'Which courses are covered?\nBCA, B.Tech CSE, B.Tech IT, MCA and other AKTU programmes — every semester.',
      'How do I request a resource?\nSign in and submit a query from your student dashboard under "Content Request".',
    ].join('\n\n'),
    is_published: true,
  },
  {
    page_type: 'home',
    section_key: 'privacy',
    title: 'Privacy Policy',
    content: [
      'We collect your email address and name when you create an account, and usage data such as pages visited and resources downloaded. We do not collect sensitive personal information.',
      'Your information is used to provide access to study resources, track your downloads and bookmarks, and send notifications about your queries. We never sell your personal data to third parties.',
      'Data is stored securely using Supabase. You can request deletion of your account and data at any time by contacting us.',
    ].join('\n\n'),
    is_published: true,
  },
  {
    page_type: 'about',
    section_key: 'intro',
    title: 'About CampusDesk',
    content: 'CampusDesk is AKTU\'s #1 student resource platform. We provide quality study materials including notes, previous year questions, solved papers, and syllabus — completely free for every student.',
    is_published: true,
  },
  {
    page_type: 'about',
    section_key: 'mission',
    title: 'Our Mission',
    content: 'To make quality academic resources accessible to every AKTU student, regardless of their economic background.',
    is_published: true,
  },
  {
    page_type: 'faq',
    section_key: 'general',
    title: 'General FAQs',
    content: JSON.stringify([
      { q: 'Is CampusDesk free?', a: 'Yes, completely free for all AKTU students.' },
      { q: 'How do I download resources?', a: 'Simply click the Download button on any resource page.' },
      { q: 'Can I upload resources?', a: 'Yes, admins can upload resources after approval by the Super Admin.' },
      { q: 'Which courses are covered?', a: 'BCA, B.Tech CSE, B.Tech IT, MCA and more AKTU courses.' },
    ]),
    is_published: true,
  },
  {
    page_type: 'announcement',
    section_key: 'latest',
    title: 'Latest Announcement',
    content: 'Welcome to CampusDesk! We are continuously adding more resources. Check back regularly for new notes, PYQs, and study materials.',
    is_published: true,
  },
]

export async function POST() {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const service = createServiceClient()
    let count = 0

    for (const item of DEFAULT_CONTENT) {
      // Check if already exists
      const { data: existing } = await service
        .from('cms_content')
        .select('id')
        .eq('page_type', item.page_type)
        .eq('section_key', item.section_key)
        .maybeSingle() as any

      if (!existing) {
        await service.from('cms_content').insert({
          ...item,
          updated_by: profile.id,
          published_by: item.is_published ? profile.id : null,
          published_at: item.is_published ? new Date().toISOString() : null,
        }) as any
        count++
      }
    }

    return NextResponse.json({ success: true, count, message: `Created ${count} CMS entries` })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
