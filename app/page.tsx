import Link from 'next/link'
import type { ReactNode } from 'react'
import { homepageCSS } from './homepage-styles'
import { codeToSlug } from '@/lib/course-slug'
import LazySection from '@/components/LazySection'
import ContentRequestForm from '@/components/ContentRequestForm'
import SubscribeForm from '@/components/SubscribeForm'
import QuickFilter from '@/components/QuickFilter'
import { AdSlot } from '@/components/AdSlot'
import JsonLd from '@/components/JsonLd'
import NavUser from '@/components/NavUser'
import { getManifest, manifestResources, manifestToRow } from '@/lib/manifest'

// ISR: page is cached and regenerated at most once per minute —
// public catalog data doesn't need per-request DB hits.
export const revalidate = 60

// Shape homepage data from the GitHub-hosted catalog manifest (DB-outage fallback)
async function dataFromManifest(): Promise<{ resourceTypes: any[]; courses: any[]; recent: any[]; cms: any[]; notices: any[] }> {
  const empty = { resourceTypes: [] as any[], courses: [] as any[], recent: [] as any[], cms: [] as any[], notices: [] as any[] }
  try {
    const m = await getManifest()
    if (!m) return empty
    const res = manifestResources(m)
    const courseCounts = new Map<string, { rc: number; sc: number }>()
    const subjectSeen = new Map<string, Set<string>>()
    for (const r of res) {
      if (r.course_id) {
        const e = courseCounts.get(r.course_id) || { rc: 0, sc: 0 }
        e.rc++
        courseCounts.set(r.course_id, e)
        if (r.subject_id) {
          const s = subjectSeen.get(r.course_id) || new Set<string>()
          if (!s.has(r.subject_id)) { s.add(r.subject_id); e.sc++ }
          subjectSeen.set(r.course_id, s)
        }
      }
    }
    return {
      resourceTypes: (m.taxonomy?.resource_types || []).filter((t: any) => t.is_active !== false),
      courses: (m.taxonomy?.courses || [])
        .filter((c: any) => c.is_active !== false)
        .map((c: any) => ({
          id: c.id, name: c.name, code: c.code, duration_years: c.duration_years,
          universities: c.universities || c.university || null,
          resource_count: courseCounts.get(c.id)?.rc || 0,
          subject_count: courseCounts.get(c.id)?.sc || 0,
        })),
      recent: res.slice(0, 6).map(manifestToRow),
      cms: [],
      notices: [],
    }
  } catch {
    return empty
  }
}

async function getData() {
  // During `next build` static generation, skip the DB entirely and use the
  // manifest — ISR (revalidate = 60) refills with live DB data on first request.
  // Prevents build timeouts when Supabase is slow/unreachable at build time.
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return dataFromManifest()
  }
  try {
    const { createServiceClient } = await import('@/lib/supabase/server')
    const supabase = createServiceClient()
    const [rt, cr, rr, cmsRes, nt, rcAgg, scAgg] = await Promise.allSettled([
      supabase.from('resource_types').select('id,name,slug,description').eq('is_active', true).limit(6),
      supabase.from('courses').select('id,name,code,duration_years,universities(name)').eq('is_active', true).order('name'),
      supabase.from('resources').select('id,title,resource_types(name),subjects(name,code)').eq('is_published', true).eq('status', 'approved').order('created_at', { ascending: false }).limit(6),
      supabase.from('cms_content').select('section_key,title,content').eq('page_type', 'home').eq('is_published', true).in('section_key', ['faq', 'hero_image']),
      supabase.from('notices').select('id,title,slug,category,published_at').eq('is_published', true).order('published_at', { ascending: false, nullsFirst: false }).limit(4),
      // Aggregate course_id lists once — counted in JS below (was: 2 queries per course)
      supabase.from('resources').select('course_id').eq('is_published', true).eq('status', 'approved').limit(20000),
      supabase.from('subjects').select('course_id').eq('is_active', true).limit(20000),
    ])
    const courses = cr.status === 'fulfilled' ? (cr.value.data || []) : []
    // Count resources/subjects per course in JS — 2 queries total instead of 2N
    const rcMap = new Map<string, number>()
    for (const r of (rcAgg.status === 'fulfilled' ? rcAgg.value.data || [] : []) as any[]) {
      if (r.course_id) rcMap.set(r.course_id, (rcMap.get(r.course_id) || 0) + 1)
    }
    const scMap = new Map<string, number>()
    for (const s of (scAgg.status === 'fulfilled' ? scAgg.value.data || [] : []) as any[]) {
      if (s.course_id) scMap.set(s.course_id, (scMap.get(s.course_id) || 0) + 1)
    }
    const coursesWithCounts = courses.map((c: any) => ({
      ...c,
      resource_count: rcMap.get(c.id) || 0,
      subject_count:  scMap.get(c.id) || 0,
    }))
    const result: { resourceTypes: any[]; courses: any[]; recent: any[]; cms: any[]; notices: any[] } = {
      resourceTypes: rt.status === 'fulfilled' ? (rt.value.data || []) : [],
      courses:       coursesWithCounts,
      recent:        rr.status === 'fulfilled' ? (rr.value.data || []) : [],
      cms:           cmsRes.status === 'fulfilled' ? (cmsRes.value.data || []) : [],
      notices:       nt.status === 'fulfilled' ? (nt.value.data || []) : [],
    }

    // DB outage → rebuild the homepage data from the GitHub-hosted catalog manifest
    if (result.resourceTypes.length === 0 && result.courses.length === 0 && result.recent.length === 0) {
      const fb = await dataFromManifest()
      result.resourceTypes = fb.resourceTypes
      result.courses = fb.courses
      result.recent = fb.recent
    }
    return result
  } catch {
    return { resourceTypes: [], courses: [], recent: [], cms: [], notices: [] }
  }
}

// FAQ content is plain text: each item is a block separated by a blank line.
// First line of the block = question, remaining lines = answer.
function parseFaqItems(content: string): { q: string; a: string }[] {
  return content
    .split(/\n\s*\n+/)
    .map((block: string) => {
      const lines = block.split('\n').map((l: string) => l.trim()).filter(Boolean)
      if (lines.length === 0) return null
      return { q: lines[0].replace(/^(Q[:.]?|Question[:.]?)\s*/i, ''), a: lines.slice(1).join(' ') }
    })
    .filter((item: any): item is { q: string; a: string } => !!item && !!item.q)
}

// Fallback durations by course code when duration_years is missing in DB.
// Normalizes codes like "BTECH-CSE"/"BTECHIT"/"b.pharm" before matching.
function durationFallback(code: string | null | undefined): number | null {
  const c = (code || '').toLowerCase().replace(/[^a-z]/g, '')
  if (/mca|mtech|mba/.test(c)) return 2
  if (/bba|bca/.test(c)) return 3
  if (/btech|be|bpharm|bsc|bcom/.test(c)) return 4
  return null
}

// Display-friendly course code: "BTECHIT"→"B.Tech IT", "BTECH-CSE"→"B.Tech CSE", etc.
function formatCourseCode(code: string | null | undefined): string {
  const c = (code || '').toLowerCase()
  if (c.includes('cse')) return 'B.Tech CSE'
  if (c.includes('btech') && c.includes('it')) return 'B.Tech IT'
  if (c.includes('btech')) return 'B.Tech'
  if (c.includes('pharm')) return c.includes('new') ? 'B.Pharm (New)' : 'B.Pharm'
  if (c.includes('bca')) return 'BCA'
  if (c.includes('mca')) return 'MCA'
  if (c.includes('bba')) return 'BBA'
  if (c.includes('bcom')) return 'B.Com'
  if (c.includes('bsc')) return 'B.Sc'
  return code || ''
}

function dedupeById(rows: any[]): any[] {
  const seenIds = new Set<string>()
  const seenTitles = new Set<string>()
  return rows.filter((r: any) => {
    if (!r?.id || seenIds.has(r.id)) return false
    // Collapse accidental duplicate uploads: same title AND same subject
    const subj = (r.subjects as any)?.name || (r.subject as any)?.name || ''
    const t = `${String(r.title || '').trim().toLowerCase()}|${String(subj).trim().toLowerCase()}`
    if (t !== '|' && seenTitles.has(t)) return false
    seenIds.add(r.id)
    if (t !== '|') seenTitles.add(t)
    return true
  })
}

export default async function HomePage() {
  const { resourceTypes, courses, recent: rawRecent, cms, notices } = await getData()
  const recent = dedupeById(rawRecent).slice(0, 6)

  const G = [
    'linear-gradient(135deg,#667eea,#764ba2)',
    'linear-gradient(135deg,#2563eb,#4f46e5)',
    'linear-gradient(135deg,#059669,#0d9488)',
    'linear-gradient(135deg,#f97316,#ef4444)',
    'linear-gradient(135deg,#ec4899,#f43f5e)',
    'linear-gradient(135deg,#7c3aed,#6d28d9)',
  ]

  const staticResources = [
    { id: '1', name: 'Notes',                   slug: 'notes',          description: 'Detailed lecture notes for every subject' },
    { id: '2', name: 'Previous Year Questions', slug: 'pyqs',           description: 'Last 10 years exam papers with solutions' },
    { id: '3', name: 'Syllabus',                slug: 'syllabus',       description: 'Complete syllabus for all AKTU programmes' },
    { id: '4', name: 'Solved Papers',           slug: 'solved-papers',  description: 'Fully solved previous year question papers' },
    { id: '5', name: 'Lab Manuals',             slug: 'lab-manuals',    description: 'Practical experiments and lab work guides' },
    { id: '6', name: 'Reference Books',         slug: 'study-material', description: 'Extra reading material and reference books' },
  ]

  const staticCourses = [
    { id: '1', code: 'BCA',        name: 'Bachelor of Computer Applications',      duration_years: 3, universities: null, resource_count: 0, subject_count: 0 },
    { id: '2', code: 'B.Tech CSE', name: 'B.Tech Computer Science & Engineering',  duration_years: 4, universities: null, resource_count: 0, subject_count: 0 },
    { id: '3', code: 'B.Tech IT',  name: 'B.Tech Information Technology',           duration_years: 4, universities: null, resource_count: 0, subject_count: 0 },
    { id: '4', code: 'MCA',        name: 'Master of Computer Applications',         duration_years: 2, universities: null, resource_count: 0, subject_count: 0 },
  ]

  const displayResources = resourceTypes.length > 0 ? resourceTypes : staticResources
  const displayCourses   = courses.length > 0 ? courses : staticCourses

  // Color + icon are keyed by content-type slug so the same type always
  // looks the same — users can scan by color as a mnemonic.
  const TYPE_STYLES: Record<string, { g: string; icon: string }> = {
    'notes':              { g: 'linear-gradient(135deg,#667eea,#764ba2)', icon: 'doc' },
    'pyqs':               { g: 'linear-gradient(135deg,#f97316,#ef4444)',   icon: 'question' },
    'syllabus':           { g: 'linear-gradient(135deg,#059669,#0d9488)', icon: 'list' },
    'solved-papers':      { g: 'linear-gradient(135deg,#ec4899,#f43f5e)', icon: 'check' },
    'model-papers':       { g: 'linear-gradient(135deg,#2563eb,#4f46e5)', icon: 'file' },
    'assignments':        { g: 'linear-gradient(135deg,#f59e0b,#d97706)', icon: 'pencil' },
    'practical-files':    { g: 'linear-gradient(135deg,#06b6d4,#0891b2)', icon: 'flask' },
    'lab-manuals':        { g: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', icon: 'flask' },
    'reference-materials':{ g: 'linear-gradient(135deg,#0ea5e9,#0284c7)', icon: 'book' },
    'study-material':     { g: 'linear-gradient(135deg,#0ea5e9,#0284c7)', icon: 'book' },
  }
  const FALLBACK_STYLES = [
    { g: 'linear-gradient(135deg,#667eea,#764ba2)', icon: 'doc' },
    { g: 'linear-gradient(135deg,#2563eb,#4f46e5)', icon: 'question' },
    { g: 'linear-gradient(135deg,#059669,#0d9488)', icon: 'list' },
    { g: 'linear-gradient(135deg,#f97316,#ef4444)', icon: 'check' },
    { g: 'linear-gradient(135deg,#ec4899,#f43f5e)', icon: 'file' },
    { g: 'linear-gradient(135deg,#7c3aed,#6d28d9)', icon: 'book' },
  ]
  const typeStyle = (slug: string | undefined, i: number) =>
    TYPE_STYLES[slug || ''] || FALLBACK_STYLES[i % FALLBACK_STYLES.length]

  // Inline SVG icons (stroke style) — crisp at any size, unlike emoji.
  const TYPE_ICONS: Record<string, ReactNode> = {
    doc:      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
    question: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
    list:     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
    check:    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
    file:     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>,
    pencil:   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>,
    flask:    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 2v7.5a2 2 0 0 1-.2.9L4.7 20a2 2 0 0 0 1.8 3h11a2 2 0 0 0 1.8-3l-5.1-9.6a2 2 0 0 1-.2-.9V2"/><line x1="8.5" y1="2" x2="15.5" y2="2"/><line x1="7" y1="16" x2="17" y2="16"/></svg>,
    book:     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>,
  }
  const FOLDER_ICON = <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 4 }}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>

  const features = [
    { e:'✅', t:'Verified Content',  d:'Every resource reviewed by educators before publishing. No spam, only quality.',  g: G[0] },
    { e:'⚡', t:'Instant Download',  d:'Find and download PDFs in one click. No sign-up needed to browse.',              g: G[3] },
    { e:'📚', t:'All Subjects',      d:'BCA, B.Tech, MCA, B.Pharm and more — coverage growing every semester.',                  g: G[2] },
    { e:'🎯', t:'PYQs & Solved Papers', d:'Practice previous year questions and study fully solved answer scripts.',            g: G[4] },
    { e:'👥', t:'Growing Community', d:'Join thousands of AKTU students. Ask questions, share notes and grow together.',        g: G[1] },
    { e:'🎁', t:'100% Free',         d:'No subscriptions, no paywalls. Everything is completely free for AKTU students.',  g: G[5] },
  ]

  // Factual highlights only — no inflated/unverifiable numbers.
  const marqueeItems: any[] = [
    '100% Free', 'No Sign-Up to Browse', 'Updated AKTU Syllabus',
    'Unit-Wise PDFs', '1-Click Download', 'All AKTU Courses',
  ].map(t => ({ type: 'trust', t }))

  // CMS-managed sections (editable by Super Admin at /superadmin/cms)
  const faqSection    = cms.find((c: any) => c.section_key === 'faq')
  const faqItems      = faqSection ? parseFaqItems(faqSection.content || '') : []
  const heroImageRow  = cms.find((c: any) => c.section_key === 'hero_image')
  const rawHeroImage  = String(heroImageRow?.content ?? '').replace(/^"|"$/g, '')
  const heroImageUrl  = /^(https?:)?\/\//.test(rawHeroImage) || rawHeroImage.startsWith('/')
    ? rawHeroImage
    : '/hero-illustration.svg'
  const heroOverlayRow = cms.find((c: any) => c.section_key === 'hero_overlay')
  const parsedOverlay  = parseFloat(String(heroOverlayRow?.content ?? '').replace(/"/g, ''))
  const overlayOpacity = Number.isFinite(parsedOverlay) ? Math.min(1, Math.max(0, parsedOverlay)) : 0.6

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: homepageCSS }} />

      {/* NAVBAR */}
      <nav className="cd-nav">
        <div className="cd-nav-inner">
          <Link href="/" className="cd-logo">
            <div className="cd-logo-icon">🎓</div>
            <span className="cd-logo-text">CampusDeskAKTU</span>
          </Link>
          <Link href="/search" className="cd-nav-search" aria-label="Search">🔍</Link>
          <div className="cd-nav-links">
            <Link href="/courses"  className="cd-nav-link">Courses</Link>
            <Link href="/notes"    className="cd-nav-link">Notes</Link>
            <Link href="/pyqs"     className="cd-nav-link">PYQs</Link>
            <Link href="/syllabus" className="cd-nav-link">Syllabus</Link>
            <Link href="/subjects" className="cd-nav-link">Subjects</Link>
            <Link href="/notices" className="cd-nav-link">Notices</Link>
            <NavUser />
          </div>
        </div>
      </nav>

      {/* HERO — image as full-bleed background, text overlaid */}
      <section
        className="cd-hero"
        style={{
          backgroundImage: `linear-gradient(rgba(239,246,255,${overlayOpacity}), rgba(245,243,255,${Math.min(1, overlayOpacity + 0.1)})), url(${heroImageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="cd-hero-blob1" />
        <div className="cd-hero-blob2" />
        <div className="cd-hero-inner">
          <div className="cd-hero-content">
          <div className="cd-badge">⚡ AKTU&apos;s #1 Student Resource Platform</div>
          <h1 className="cd-h1">
            Study Smarter,{' '}
            <span className="cd-grad">Score Higher</span>
          </h1>
          <p className="cd-sub">
            Access curated notes, PYQs, solved papers, and syllabus — all free for every AKTU student.
          </p>
          <form className="cd-search-wrap" action="/search" method="get" {...({ toolname: 'search_study_materials', tooldescription: 'Search CampusDeskAKTU for AKTU study materials — notes, PYQs, syllabus, solved papers — by keyword' } as any)}>
            <span style={{ padding: '0 8px', fontSize: 18 }} aria-hidden="true">🔍</span>
            <input className="cd-search-input" type="text" name="q" aria-label="Search study materials" placeholder="Search notes, PYQs, subjects…" />
            <button className="cd-search-btn" type="submit">Search</button>
          </form>
          <div className="cd-ctas">
            <Link href="/courses"  className="cd-cta-sec">📚 Browse by Course →</Link>
          </div>
          </div>
        </div>
      </section>

      {/* QUICK FILTER — course → semester → subject jump */}
      <QuickFilter />

      {/* AD — homepage_top placement */}
      <AdSlot placement="homepage_top" style={{ maxWidth: 900, margin: '24px auto', padding: '0 24px' }} />

      {/* STATS — infinite marquee */}
      <section className="cd-stats">
        <div className="cd-marquee">
          <div className="cd-marquee-track">
            {[...marqueeItems, ...marqueeItems].map((item: any, i: number) => (
              <span className="cd-marquee-chip" key={i}>✅ {item.t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* RESOURCE TYPES */}
      <section className="cd-section">
        <div className="cd-section-inner">
          <div className="cd-section-head">
            <div className="cd-section-pill" style={{ background: '#eef2ff', color: '#2563eb' }}>📚 Study Resources</div>
            <h2 className="cd-section-h2">Everything You Need</h2>
            <p className="cd-section-p">Select a resource type, pick your course and semester — find what you need instantly.</p>
          </div>
          <LazySection animation="fadeInUp" className="animate-stagger">
          <div className="cd-grid-3">
            {displayResources.map((r: any, i: number) => {
              const ts = typeStyle(r.slug, i)
              return (
                <Link href={'/courses?type=' + (r.slug || 'notes')} key={r.id} className="cd-rcard">
                  <div className="cd-rcard-icon" style={{ background: ts.g }}>{TYPE_ICONS[ts.icon]}</div>
                  <div className="cd-rcard-title">{r.name}</div>
                  <div className="cd-rcard-desc">{r.description || 'Access study materials for all subjects'}</div>
                  <div className="cd-rcard-link">Select Course →</div>
                </Link>
              )
            })}
          </div>
          </LazySection>
        </div>
      </section>

      {/* COURSES */}
      <section className="cd-section-bg">
        <div className="cd-section-inner">
          <div className="cd-section-head">
            <div className="cd-section-pill" style={{ background: '#ecfdf5', color: '#059669' }}>🎓 Courses</div>
            <h2 className="cd-section-h2">Pick Your Course</h2>
            <p className="cd-section-p">Resources for all major AKTU programmes</p>
          </div>
          <LazySection animation="scaleIn">
          <div className="cd-grid-4">
            {displayCourses.map((c: any, i: number) => (
              <Link key={c.id} href={`/courses/${codeToSlug(c.code)}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="cd-ccard">
                  <div className="cd-ccard-stripe" style={{ background: G[i % G.length] }} />
                  <div className="cd-ccard-body">
                    <div className="cd-ccard-code" style={{ background: G[i % G.length] }}>{formatCourseCode(c.code)}</div>
                    <div className="cd-ccard-name">{c.name}</div>
                    <div className="cd-ccard-uni">{c.universities ? (c.universities as any).name : 'Dr. A.P.J. Abdul Kalam Technical University'}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
                      <span className="cd-ccard-pill">{c.duration_years || durationFallback(c.code) || '—'} Years</span>
                      <span className="cd-ccard-pill" style={{ background: '#ecfdf5', color: '#059669' }}>{c.resource_count ?? 0} Resources</span>
                      <span className="cd-ccard-pill" style={{ background: '#fdf4ff', color: '#7c3aed' }}>{c.subject_count ?? 0} Subjects</span>
                      {(c.resource_count ?? 0) === 0 && (
                        <span className="cd-ccard-pill" style={{ background: '#fef3c7', color: '#b45309' }}>Coming Soon</span>
                      )}
                    </div>
                    {(c.resource_count ?? 0) === 0 ? (
                      <div style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600, marginTop: 6 }}>Content uploading soon</div>
                    ) : (
                      <div style={{ fontSize: 12, color: '#2563eb', fontWeight: 700, marginTop: 6 }}>Explore →</div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
          </LazySection>
        </div>
      </section>

      {/* FEATURES */}
      <section className="cd-section">
        <div className="cd-section-inner">
          <div className="cd-section-head" style={{ marginBottom: 36 }}>
            <h2 className="cd-section-h2">Why Students Love CampusDeskAKTU</h2>
          </div>
          <LazySection animation="fadeInUp" className="animate-stagger">
          <div className="cd-feat-grid">
            {features.map((f, i) => (
              <div key={i} className="cd-feat">
                <div className="cd-feat-icon" style={{ background: f.g }}>{f.e}</div>
                <div className="cd-feat-title">{f.t}</div>
                <div className="cd-feat-desc">{f.d}</div>
              </div>
            ))}
          </div>
          </LazySection>
        </div>
      </section>

      {/* RECENT */}
      {recent.length > 0 && (
        <section className="cd-section-bg">
          <div className="cd-section-inner">
            <div className="cd-recent-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {FOLDER_ICON}
                <div>
                  <h2 className="cd-recent-h2">Recently Added</h2>
                  <p className="cd-recent-sub">Freshly uploaded study materials</p>
                </div>
              </div>
              <Link href="/notes" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'none', fontSize: 14, marginTop: 6 }}>View All →</Link>
            </div>
            <div className="cd-grid-3">
              {recent.map((r: any, i: number) => (
                <Link href={'/resources/' + r.id} key={r.id} className="cd-ritem">
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flex: 1 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 12, background: G[i % G.length], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>📄</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3 }}>
                        {(r.resource_types as any)?.name || 'Resource'}
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {r.title}
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8' }}>
                    <span>
                      {(r.subjects as any)?.name || 'General'}
                      {(r.subjects as any)?.code ? ` (${(r.subjects as any).code})` : ''}
                    </span>
                    <span style={{ color: '#2563eb', fontWeight: 600 }}>Download ⬇</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* LATEST UPDATES — AKTU notices, exam schedules, results */}
      {notices.length > 0 && (
        <section style={{ maxWidth: 1100, margin: '0 auto', padding: '56px 24px 8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', margin: 0 }}>📢 Latest AKTU Updates</h2>
              <p style={{ color: '#64748b', fontSize: 14, margin: '4px 0 0' }}>Notices, exam schedules, results & scholarships</p>
            </div>
            <Link href="/notices" style={{ color: '#2563eb', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>View all →</Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 14 }}>
            {notices.map((n: any) => (
              <Link key={n.id} href={`/notices/${n.slug}`} style={{ background: '#fff', borderRadius: 16, padding: '18px 20px', border: '1.5px solid #f1f5f9', textDecoration: 'none', color: 'inherit', transition: 'transform .15s, box-shadow .15s' }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', lineHeight: 1.4, marginBottom: 8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.title}</div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  {n.published_at ? new Date(n.published_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''} · Read →
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQ structured data — helps Google rich results and AI answer engines */}
      {faqItems.length > 0 && (
        <JsonLd data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqItems.map(item => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
          })),
        }} />
      )}

      {/* FAQ — managed via CMS (Super Admin → CMS → Home → faq) */}
      {faqItems.length > 0 && (
        <section style={{ maxWidth: 900, margin: '0 auto', padding: '64px 24px' }}>
          <LazySection animation="fadeInUp">
            <h2 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', textAlign: 'center', marginBottom: 8 }}>
              {faqSection?.title || 'Frequently Asked Questions'}
            </h2>
            <p style={{ color: '#64748b', textAlign: 'center', marginBottom: 36, fontSize: 15 }}>
              Everything you need to know about CampusDeskAKTU
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {faqItems.map((item, i) => (
                <div key={i} style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 15, marginBottom: 6 }}>❓ {item.q}</div>
                  <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.7, margin: 0 }}>{item.a}</p>
                </div>
              ))}
            </div>
          </LazySection>
        </section>
      )}

      {/* AD — homepage_bottom placement */}
      <AdSlot placement="homepage_bottom" style={{ maxWidth: 900, margin: '0 auto 48px', padding: '0 24px' }} />

      {/* CONTENT REQUEST + SUBSCRIBE — public, no login required */}
      <section id="content-request" style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 64px', scrollMarginTop: 80 }}>
        <LazySection animation="fadeInUp">
          <div style={{ background: 'linear-gradient(135deg,#eff6ff,#f5f3ff)', borderRadius: 16, padding: '40px 36px', border: '1.5px solid #e0e7ff' }}>
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>🔎</div>
              <h2 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', margin: '0 0 8px' }}>Can&apos;t Find What You Need?</h2>
              <p style={{ color: '#64748b', fontSize: 15, margin: 0 }}>
                Request missing content or subscribe for the latest updates — we notify you when it&apos;s live.
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 24 }}>
              <div style={{ background: '#fff', borderRadius: 16, padding: '28px 26px', border: '1.5px solid #e0e7ff', boxShadow: '0 2px 10px rgba(79,70,229,0.06)', minHeight: 520, display: 'flex', flexDirection: 'column' }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 16 }}>📥 Request Content</div>
                <div style={{ flex: 1 }}><ContentRequestForm courses={displayCourses} /></div>
              </div>
              <div style={{ background: '#fff', borderRadius: 16, padding: '28px 26px', border: '1.5px solid #bbf7d0', boxShadow: '0 2px 10px rgba(16,185,129,0.06)', minHeight: 520, display: 'flex', flexDirection: 'column' }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 16 }}>🔔 Get Recent Updates</div>
                <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 16px', lineHeight: 1.6 }}>
                  New PYQs, notes, lab manuals and notices — straight to your inbox. No spam, unsubscribe anytime.
                </p>
                <div style={{ flex: 1 }}><SubscribeForm /></div>
              </div>
            </div>
            <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: 12, margin: '24px 0 0' }}>
              🔒 Secured with Supabase. We never share your personal details.
            </p>
          </div>
        </LazySection>
      </section>

      {/* FOOTER */}
      <footer className="cd-footer">
        <div className="cd-footer-grid">
          <div className="cd-footer-cols">
            <div>
              <div className="cd-footer-logo">
                <div className="cd-footer-logo-icon">🎓</div>
                <span className="cd-footer-logo-text">CampusDeskAKTU</span>
              </div>
              <p className="cd-footer-p">Your complete AKTU academic resource hub. Free for every student.</p>
            </div>
            {[
              { title: 'Resources', links: [['Notes','/notes'],['PYQs','/pyqs'],['Syllabus','/syllabus'],['Solved Papers','/solved-papers'],['Subjects','/subjects'],['Notices & Updates','/notices']] as [string,string][] },
              { title: 'Company',   links: [['About','/about'],['Contact','/contact'],['Privacy','/privacy'],['Terms','/terms']] as [string,string][] },
              { title: 'Account',   links: [['Sign In','/sign-in'],['Sign Up','/sign-up'],['Dashboard','/student']] as [string,string][] },
            ].map(col => (
              <div key={col.title}>
                <div className="cd-footer-h4">{col.title}</div>
                <ul className="cd-footer-ul">
                  {col.links.map(([name, href]) => (
                    <li key={name}><Link href={href} className="cd-footer-a">{name}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="cd-footer-bottom">
            <span>© {new Date().getFullYear()} CampusDeskAKTU. All rights reserved.</span>
            <span>Built for AKTU students ❤️</span>
          </div>
        </div>
      </footer>
    </>
  )
}
