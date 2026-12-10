import Link from 'next/link'
import type { ReactNode } from 'react'
import { homepageCSS } from './homepage-styles'
import { codeToSlug } from '@/lib/course-slug'
import LazySection from '@/components/LazySection'
import ContentRequestForm from '@/components/ContentRequestForm'
import QuickFilter from '@/components/QuickFilter'
import { AdSlot } from '@/components/AdSlot'
import JsonLd from '@/components/JsonLd'
import { getManifest, manifestResources, manifestToRow } from '@/lib/manifest'

// ISR: page is cached and regenerated at most once per minute —
// public catalog data doesn't need per-request DB hits.
export const revalidate = 60

async function getData() {
  try {
    const { createServiceClient } = await import('@/lib/supabase/server')
    const supabase = createServiceClient()
    const [rt, cr, rr, cmsRes] = await Promise.allSettled([
      supabase.from('resource_types').select('id,name,slug,description').eq('is_active', true).limit(6),
      supabase.from('courses').select('id,name,code,duration_years,universities(name)').eq('is_active', true).order('name'),
      supabase.from('resources').select('id,title,resource_types(name),subjects(name,code)').eq('is_published', true).eq('status', 'approved').order('created_at', { ascending: false }).limit(6),
      supabase.from('cms_content').select('section_key,title,content').eq('page_type', 'home').eq('is_published', true).in('section_key', ['faq', 'hero_image']),
    ])
    const courses = cr.status === 'fulfilled' ? (cr.value.data || []) : []
    // Fetch resource and subject counts per course
    const coursesWithCounts = await Promise.all(
      courses.map(async (c: any) => {
        try {
          const [rcRes, scRes] = await Promise.allSettled([
            supabase.from('resources').select('id', { count: 'exact', head: true }).eq('course_id', c.id).eq('is_published', true),
            supabase.from('subjects').select('id', { count: 'exact', head: true }).eq('course_id', c.id).eq('is_active', true),
          ])
          return {
            ...c,
            resource_count: rcRes.status === 'fulfilled' ? (rcRes.value.count || 0) : 0,
            subject_count:  scRes.status === 'fulfilled' ? (scRes.value.count || 0) : 0,
          }
        } catch {
          return { ...c, resource_count: 0, subject_count: 0 }
        }
      })
    )
    const result: { resourceTypes: any[]; courses: any[]; recent: any[]; cms: any[] } = {
      resourceTypes: rt.status === 'fulfilled' ? (rt.value.data || []) : [],
      courses:       coursesWithCounts,
      recent:        rr.status === 'fulfilled' ? (rr.value.data || []) : [],
      cms:           cmsRes.status === 'fulfilled' ? (cmsRes.value.data || []) : [],
    }

    // DB outage → rebuild the homepage data from the GitHub-hosted catalog manifest
    if (result.resourceTypes.length === 0 && result.courses.length === 0 && result.recent.length === 0) {
      try {
        const m = await getManifest()
        if (m) {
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
          result.resourceTypes = (m.taxonomy?.resource_types || []).filter((t: any) => t.is_active !== false)
          result.courses = (m.taxonomy?.courses || [])
            .filter((c: any) => c.is_active !== false)
            .map((c: any) => ({
              id: c.id, name: c.name, code: c.code, duration_years: c.duration_years,
              universities: c.universities || c.university || null,
              resource_count: courseCounts.get(c.id)?.rc || 0,
              subject_count: courseCounts.get(c.id)?.sc || 0,
            }))
          result.recent = res.slice(0, 6).map(manifestToRow)
        }
      } catch {}
    }
    return result
  } catch {
    return { resourceTypes: [], courses: [], recent: [], cms: [] }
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
  const { resourceTypes, courses, recent: rawRecent, cms } = await getData()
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
    { id: '1', name: 'Notes',                   slug: 'notes',          description: 'Study notes and lecture materials' },
    { id: '2', name: 'Previous Year Questions', slug: 'pyqs',           description: 'Past year papers & solutions' },
    { id: '3', name: 'Syllabus',                slug: 'syllabus',       description: 'Course syllabus and curriculum' },
    { id: '4', name: 'Assignments',             slug: 'assignments',    description: 'Practice problems and assignments' },
    { id: '5', name: 'Solved Papers',           slug: 'solved-papers',  description: 'With answers and explanations' },
    { id: '6', name: 'Reference Books',         slug: 'study-material', description: 'Recommended books and materials' },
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
            <span className="cd-logo-text">CampusDesk</span>
          </Link>
          <div className="cd-nav-links">
            <Link href="/" className="cd-nav-link">Home</Link>
            <Link href="/courses" className="cd-nav-link">Courses</Link>
            <Link href="/notes" className="cd-nav-link">Notes</Link>
            <Link href="/pyqs" className="cd-nav-link">PYQs</Link>
            <Link href="/syllabus" className="cd-nav-link">Syllabus</Link>
            <Link href="/solved-papers" className="cd-nav-link">More</Link>
          </div>
          <div className="cd-nav-actions">
            <button className="cd-icon-btn" aria-label="Toggle dark mode">🌙</button>
            <button className="cd-icon-btn" aria-label="Notifications">🔔</button>
            <Link href="/sign-up" className="cd-btn-primary">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section
        className="cd-hero"
        style={{
          backgroundImage: `linear-gradient(rgba(139,92,246,${overlayOpacity}), rgba(79,70,229,${Math.min(1, overlayOpacity + 0.1)})), url(${heroImageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="cd-hero-blob1" />
        <div className="cd-hero-blob2" />
        <div className="cd-hero-inner">
          <div className="cd-hero-content">
            <h1 className="cd-h1">
              Your Campus. Your Resources. Your Success.
            </h1>
            <p className="cd-sub">
              Access thousands of notes, PYQs, solved papers and syllabus - all for free for every AKTU student.
            </p>
            <form className="cd-search-wrap" action="/search" method="get" {...({ toolname: 'search_study_materials', tooldescription: 'Search CampusDesk for AKTU study materials — notes, PYQs, syllabus, solved papers — by keyword' } as any)}>
              <input className="cd-search-input" type="text" name="q" aria-label="Search study materials" placeholder="Search notes, PYQs, subjects..." />
              <button className="cd-search-btn" type="submit">Search</button>
            </form>
            <div className="cd-cat-buttons">
              <Link href="/notes" className="cd-cat-btn">
                <span className="cd-cat-icon">📄</span>
                <span>Notes</span>
              </Link>
              <Link href="/pyqs" className="cd-cat-btn">
                <span className="cd-cat-icon">❓</span>
                <span>PYQs</span>
              </Link>
              <Link href="/syllabus" className="cd-cat-btn">
                <span className="cd-cat-icon">📋</span>
                <span>Syllabus</span>
              </Link>
              <Link href="/solved-papers" className="cd-cat-btn">
                <span className="cd-cat-icon">✅</span>
                <span>Solved Papers</span>
              </Link>
              <Link href="/assignments" className="cd-cat-btn">
                <span className="cd-cat-icon">✏️</span>
                <span>Assignments</span>
              </Link>
            </div>
            <div className="cd-hero-overlay-text">
              <div className="cd-grad-cap">🎓</div>
              <div className="cd-overlay-msg">Study Smart Achieve More</div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS SECTION */}
      <section className="cd-stats-section">
        <div className="cd-stats-grid">
          <div className="cd-stat-item">
            <div className="cd-stat-icon">📚</div>
            <div className="cd-stat-num">10K+</div>
            <div className="cd-stat-label">Total Resources</div>
          </div>
          <div className="cd-stat-item">
            <div className="cd-stat-icon">⬇️</div>
            <div className="cd-stat-num">98K+</div>
            <div className="cd-stat-label">Total Downloads</div>
          </div>
          <div className="cd-stat-item">
            <div className="cd-stat-icon">🆓</div>
            <div className="cd-stat-num">100%</div>
            <div className="cd-stat-label">Free Content</div>
          </div>
          <div className="cd-stat-item">
            <div className="cd-stat-icon">👥</div>
            <div className="cd-stat-num">5K+</div>
            <div className="cd-stat-label">Active Students</div>
          </div>
        </div>
      </section>

      {/* EXPLORE RESOURCES SECTION */}
      <section className="cd-section">
        <div className="cd-section-inner">
          <div className="cd-section-head">
            <h2 className="cd-section-h2">Explore Resources - Everything You Need</h2>
            <p className="cd-section-p">Find the right resources for your course and semester.</p>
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
                      <div style={{ fontSize: 12, color: '#4f46e5', fontWeight: 700, marginTop: 6 }}>Explore →</div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
          </LazySection>
        </div>
      </section>

      {/* RECENTLY UPLOADED & TRENDING */}
      {recent.length > 0 && (
        <section className="cd-section">
          <div className="cd-section-inner">
            <div className="cd-two-col-grid">
              <div className="cd-recent-col">
                <div className="cd-col-header">
                  <h2 className="cd-col-h2">Recently Uploaded</h2>
                  <Link href="/notes" className="cd-view-all">View All →</Link>
                </div>
                <div className="cd-resource-list">
                  {recent.slice(0, 5).map((r: any, i: number) => (
                    <Link href={'/resources/' + r.id} key={r.id} className="cd-list-item">
                      <div className="cd-list-icon">📄</div>
                      <div className="cd-list-content">
                        <div className="cd-list-title">{r.title}</div>
                        <div className="cd-list-meta">
                          <span>{(r.subjects as any)?.name || 'General'}</span>
                          <span>•</span>
                          <span>Just now</span>
                        </div>
                      </div>
                      <div className="cd-list-download">⬇️</div>
                    </Link>
                  ))}
                </div>
              </div>
              <div className="cd-trending-col">
                <div className="cd-col-header">
                  <h2 className="cd-col-h2">Trending Resources</h2>
                  <Link href="/notes" className="cd-view-all">View All →</Link>
                </div>
                <div className="cd-resource-list">
                  {recent.slice(0, 5).map((r: any, i: number) => (
                    <Link href={'/resources/' + r.id} key={`trend-${r.id}`} className="cd-list-item">
                      <div className="cd-list-icon">📄</div>
                      <div className="cd-list-content">
                        <div className="cd-list-title">{r.title}</div>
                        <div className="cd-list-meta">
                          <span>{(r.subjects as any)?.name || 'General'}</span>
                          <span>•</span>
                          <span>2.4K views</span>
                        </div>
                      </div>
                      <div className="cd-list-download">⬇️</div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* AD — homepage_top placement */}
      <AdSlot placement="homepage_top" style={{ maxWidth: 900, margin: '24px auto', padding: '0 24px' }} />

      {/* REQUEST STUDY MATERIAL */}
      <section id="content-request" style={{ maxWidth: 900, margin: '0 auto', padding: '64px 24px', scrollMarginTop: 80 }}>
        <LazySection animation="fadeInUp">
          <div style={{ background: 'linear-gradient(135deg,#f5f3ff,#eef2ff)', borderRadius: 20, padding: '48px 40px', border: '1.5px solid #e0e7ff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 32 }}>
              <div style={{ fontSize: 48 }}>📨</div>
              <div>
                <h2 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: '0 0 8px' }}>Need Something? Request Study Material</h2>
                <p style={{ color: '#64748b', fontSize: 16, margin: 0 }}>
                  Can't find what you need? Request it and our team will add it.
                </p>
              </div>
            </div>
            <ContentRequestForm />
            <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: 12, margin: '18px 0 0' }}>
              🔒 Secured with Supabase. We never share your personal details.
            </p>
          </div>
        </LazySection>
      </section>

      {/* COMMUNITY / TESTIMONIAL */}
      <section className="cd-section-bg">
        <div className="cd-section-inner">
          <div className="cd-section-head">
            <h2 className="cd-section-h2">Our Community - Trusted by Thousands of AKTU Students</h2>
            <p className="cd-section-p">Join our growing community of learners and achievers.</p>
          </div>
          <div className="cd-community-stats">
            <div className="cd-community-stat">
              <div className="cd-community-num">5K+</div>
              <div className="cd-community-label">Active Students</div>
            </div>
            <div className="cd-community-stat">
              <div className="cd-community-num">4.8/5</div>
              <div className="cd-community-label">User Rating</div>
            </div>
            <div className="cd-community-stat">
              <div className="cd-community-num">100%</div>
              <div className="cd-community-label">Trusted Platform</div>
            </div>
          </div>
          <div className="cd-testimonial-card">
            <div className="cd-testimonial-content">
              <div className="cd-testimonial-quote">
                "CampusDesk has been a game-changer for my studies. The notes are comprehensive and the PYQs helped me score 85% in my semester exams!"
              </div>
              <div className="cd-testimonial-author">
                <div className="cd-testimonial-avatar">👤</div>
                <div className="cd-testimonial-info">
                  <div className="cd-testimonial-name">Arun Kumar Yadav</div>
                  <div className="cd-testimonial-role">B.Tech CSE Student • AKTU</div>
                </div>
              </div>
            </div>
            <div className="cd-testimonial-graphic">
              <div className="cd-together-text">Together We Learn Better</div>
            </div>
          </div>
        </div>
      </section>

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
            <h2 style={{ fontSize: 30, fontWeight: 900, color: '#0f172a', textAlign: 'center', marginBottom: 8 }}>
              {faqSection?.title || 'Frequently Asked Questions'}
            </h2>
            <p style={{ color: '#64748b', textAlign: 'center', marginBottom: 36, fontSize: 15 }}>
              Everything you need to know about CampusDesk
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {faqItems.map((item, i) => (
                <div key={i} style={{ background: '#fff', borderRadius: 14, padding: '20px 24px', border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 15, marginBottom: 6 }}>❓ {item.q}</div>
                  <p style={{ color: '#475569', fontSize: 14, lineHeight: 1.7, margin: 0 }}>{item.a}</p>
                </div>
              ))}
            </div>
          </LazySection>
        </section>
      )}

      {/* AD — homepage_bottom placement */}
      <AdSlot placement="homepage_bottom" style={{ maxWidth: 900, margin: '0 auto 48px', padding: '0 24px' }} />

      {/* FOOTER */}
      <footer className="cd-footer">
        <div className="cd-footer-grid">
          <div className="cd-footer-main">
            <div className="cd-footer-logo">
              <div className="cd-footer-logo-icon">🎓</div>
              <span className="cd-footer-logo-text">CampusDesk</span>
            </div>
            <p className="cd-footer-p">Your complete AKTU academic resource hub. Free for every student.</p>
            <div className="cd-social-icons">
              <a href="#" className="cd-social-icon" aria-label="YouTube">▶️</a>
              <a href="#" className="cd-social-icon" aria-label="Telegram">✈️</a>
              <a href="#" className="cd-social-icon" aria-label="Instagram">📷</a>
              <a href="#" className="cd-social-icon" aria-label="GitHub">💻</a>
            </div>
          </div>
          <div className="cd-footer-cols">
            {[
              { title: 'Resources', links: [['Notes','/notes'],['PYQs','/pyqs'],['Syllabus','/syllabus'],['Solved Papers','/solved-papers']] as [string,string][] },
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
        </div>
        <div className="cd-footer-bottom">
          <div className="cd-footer-newsletter">
            <span className="cd-newsletter-text">Get latest resources and updates.</span>
            <form className="cd-newsletter-form">
              <input type="email" placeholder="Enter your email" className="cd-newsletter-input" />
              <button type="submit" className="cd-newsletter-btn">Send</button>
            </form>
          </div>
          <div className="cd-footer-copyright">
            <span>© {new Date().getFullYear()} CampusDesk. All rights reserved.</span>
            <span>Built for AKTU Students.</span>
          </div>
        </div>
      </footer>
    </>
  )
}
