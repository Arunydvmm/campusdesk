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
    section_key: 'hero_overlay',
    title: 'Hero Overlay Opacity',
    content: '0.6',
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
      'Is CampusDeskAKTU free?\nYes, completely free for all AKTU students. No subscriptions or paywalls.',
      'How do I download resources?\nOpen any resource page and click the Download button. No sign-up needed to browse.',
      'Which courses are covered?\nBCA, B.Tech CSE, B.Tech IT, MCA and other AKTU programmes — every semester.',
      'How do I request a resource?\nYou can submit a request directly using the "Can\'t Find What You Need?" form at the bottom of this page—no sign-up required—or from your student dashboard if you\'re signed in.',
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
    title: 'About CampusDeskAKTU',
    content: 'CampusDeskAKTU is AKTU\'s #1 student resource platform. We provide quality study materials including notes, previous year questions, solved papers, and syllabus — completely free for every student.',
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
      { q: 'Is CampusDeskAKTU free?', a: 'Yes, completely free for all AKTU students.' },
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
    content: 'Welcome to CampusDeskAKTU! We are continuously adding more resources. Check back regularly for new notes, PYQs, and study materials.',
    is_published: true,
  },
  // ── Privacy Policy page ──
  { page_type: 'privacy', section_key: 'header', title: 'Page Header', content: 'Last updated: December 2026', is_published: true },
  { page_type: 'privacy', section_key: 'info-we-collect', title: '1. Information We Collect', content: 'When you create an account, we collect your email address and name. When you browse, we may collect usage data such as pages visited and resources downloaded. We do not collect sensitive personal information.', is_published: true },
  { page_type: 'privacy', section_key: 'how-we-use', title: '2. How We Use Your Information', content: 'We use your information to: provide access to study resources, track your downloads and bookmarks, send notifications about your queries and submissions, and improve our platform.', is_published: true },
  { page_type: 'privacy', section_key: 'data-storage', title: '3. Data Storage', content: 'Your data is stored securely using Supabase (PostgreSQL). We do not sell your personal information to third parties.', is_published: true },
  { page_type: 'privacy', section_key: 'cookies', title: '4. Cookies', content: 'We use session cookies to keep you logged in. We do not use tracking cookies for advertising purposes.', is_published: true },
  { page_type: 'privacy', section_key: 'third-party', title: '5. Third-Party Services', content: 'We use Supabase for database and authentication, and Vercel for hosting. These services have their own privacy policies.', is_published: true },
  { page_type: 'privacy', section_key: 'file-storage', title: '6. File Storage', content: 'Uploaded resources are stored on Supabase Storage or Google Drive. Files are accessible to all users of the platform.', is_published: true },
  { page_type: 'privacy', section_key: 'your-rights', title: '7. Your Rights', content: 'You can request deletion of your account and data by contacting us. You can update your profile information from your dashboard.', is_published: true },
  { page_type: 'privacy', section_key: 'changes', title: '8. Changes to This Policy', content: 'We may update this policy periodically. Continued use of CampusDeskAKTU after changes constitutes acceptance of the updated policy.', is_published: true },
  { page_type: 'privacy', section_key: 'contact', title: '9. Contact Us', content: 'For privacy-related questions, contact us through the Contact page.', is_published: true },
  // ── Terms of Service page ──
  { page_type: 'terms', section_key: 'header', title: 'Page Header', content: 'Last updated: December 2026', is_published: true },
  { page_type: 'terms', section_key: 'acceptance', title: '1. Acceptance of Terms', content: 'By accessing or using CampusDeskAKTU, you agree to be bound by these Terms of Service. If you do not agree, please do not use the platform.', is_published: true },
  { page_type: 'terms', section_key: 'about', title: '2. About CampusDeskAKTU', content: 'CampusDeskAKTU is a free academic resource platform for students. It provides study materials including notes, previous year questions, syllabus documents and solved papers for various courses.', is_published: true },
  { page_type: 'terms', section_key: 'free-access', title: '3. Free Access', content: 'All resources on CampusDeskAKTU are provided free of charge. We may change, suspend or discontinue any part of the service at any time without notice.', is_published: true },
  { page_type: 'terms', section_key: 'accounts', title: '4. User Accounts', content: 'You are responsible for maintaining the confidentiality of your account credentials and for all activity under your account. You must provide accurate information when creating an account.', is_published: true },
  { page_type: 'terms', section_key: 'acceptable-use', title: '5. Acceptable Use', content: 'You agree not to: misuse the service, attempt to gain unauthorized access, upload malicious content, scrape or bulk-download resources for redistribution, or use the platform for any unlawful purpose.', is_published: true },
  { page_type: 'terms', section_key: 'content', title: '6. Content & Intellectual Property', content: 'Study materials are uploaded by administrators and contributors. CampusDeskAKTU is not affiliated with Dr. A.P.J. Abdul Kalam Technical University (AKTU) or any other institution. All trademarks belong to their respective owners. If you believe content infringes your rights, contact us and we will review and remove it.', is_published: true },
  { page_type: 'terms', section_key: 'disclaimer', title: '7. Disclaimer', content: 'Resources are provided "as is" for educational purposes. While we strive for accuracy, we do not guarantee that all materials are complete, correct or up to date. Always verify important information with official sources.', is_published: true },
  { page_type: 'terms', section_key: 'liability', title: '8. Limitation of Liability', content: 'CampusDeskAKTU shall not be liable for any indirect, incidental or consequential damages arising from your use of the platform or reliance on its content.', is_published: true },
  { page_type: 'terms', section_key: 'changes', title: '9. Changes to Terms', content: 'We may update these terms from time to time. Continued use of CampusDeskAKTU after changes constitutes acceptance of the updated terms.', is_published: true },
  { page_type: 'terms', section_key: 'contact', title: '10. Contact', content: 'For questions about these terms, please visit our Contact page.', is_published: true },
  // ── Contact page ──
  {
    page_type: 'contact',
    section_key: 'header',
    title: 'Contact Page Header',
    content: 'Have a question, found an issue, or want to request a resource? We are here to help.',
    is_published: true,
  },
  {
    page_type: 'contact',
    section_key: 'channels',
    title: 'Contact Channels',
    content: JSON.stringify([
      { emoji: '📧', title: 'Email',            description: 'support@campusdeskaktu.com', href: 'mailto:support@campusdeskaktu.com' },
      { emoji: '💬', title: 'Queries',          description: 'Submit a query from your student dashboard and our admin team will respond.', href: '/student/queries/new' },
      { emoji: '📚', title: 'Resource Request', description: 'Looking for a specific study material? Browse courses and let us know what is missing.', href: '/courses' },
    ]),
    is_published: true,
  },
  // ── AI Chatbot settings (system) ──
  {
    page_type: 'system',
    section_key: 'chatbot',
    title: 'AI Chatbot Settings',
    content: JSON.stringify({
      enabled: true,
      welcome_message: "Hi! I'm the CampusDeskAKTU assistant. Ask me anything about AKTU notes, PYQs, syllabus or study tips.",
      suggestions: ['Notes', 'Previous Year Questions', 'Syllabus', 'Solved Papers', 'Lab Manuals', 'Study Material'],
      system_prompt: '',
    }),
    is_published: true,
  },
  // ── Contact page FAQ ──
  {
    page_type: 'contact',
    section_key: 'faq',
    title: 'Frequently Asked Questions',
    content: [
      'How do I report a broken or incorrect resource?\nOpen the resource page and click "Report Issue", or submit a query from your student dashboard under the "Content Request" category.',
      'How do I request a new resource?\nUse the query form at /student/queries/new and choose the "Content Request" category. Include the course, semester and subject.',
      'I cannot sign in. What should I do?\nUse the "Forgot password?" link on the sign-in page to reset your password, or contact us by email.',
    ].join('\n\n'),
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
        } as any) as any
        count++
      }
    }

    return NextResponse.json({ success: true, count, message: `Created ${count} CMS entries` })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
