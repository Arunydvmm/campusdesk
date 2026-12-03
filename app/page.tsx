import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  let supabase: any = null
  let resourceTypes: any[] = []
  let courses: any[] = []
  let recentResources: any[] = []

  try {
    supabase = await createClient()
  } catch {}

  if (supabase) {
    try { const { data } = await supabase.from('resource_types').select('*').eq('is_active', true).limit(6) as any; resourceTypes = data || [] } catch {}
    try { const { data } = await supabase.from('courses').select('*, universities(name)').eq('is_active', true).limit(4) as any; courses = data || [] } catch {}
    try {
      const { data } = await supabase.from('resources').select('*, resource_types(name), subjects(name)').eq('is_published', true).order('created_at', { ascending: false }).limit(6) as any
      recentResources = data || []
    } catch {}
  }

  const gradients = [
    'linear-gradient(135deg,#667eea,#764ba2)',
    'linear-gradient(135deg,#2563eb,#4f46e5)',
    'linear-gradient(135deg,#059669,#0d9488)',
    'linear-gradient(135deg,#f97316,#ef4444)',
    'linear-gradient(135deg,#ec4899,#f43f5e)',
    'linear-gradient(135deg,#7c3aed,#6d28d9)',
  ]

  const staticResources = [
    { name: 'Notes', desc: 'Detailed lecture notes for every subject and unit', slug: 'notes' },
    { name: 'Previous Year Questions', desc: 'Last 10 years exam papers with solutions', slug: 'pyqs' },
    { name: 'Syllabus', desc: 'Complete syllabus for all AKTU programmes', slug: 'syllabus' },
    { name: 'Solved Papers', desc: 'Fully solved previous year question papers', slug: 'solved-papers' },
    { name: 'Lab Manuals', desc: 'Practical experiments and lab work guides', slug: 'lab-manuals' },
    { name: 'Reference Books', desc: 'Extra reading material and reference books', slug: 'study-material' },
  ]

  const staticCourses = [
    { code: 'BCA', name: 'Bachelor of Computer Applications', years: '3 Years' },
    { code: 'B.Tech CSE', name: 'B.Tech Computer Science & Engineering', years: '4 Years' },
    { code: 'B.Tech IT', name: 'B.Tech Information Technology', years: '4 Years' },
    { code: 'MCA', name: 'Master of Computer Applications', years: '2 Years' },
  ]

  const features = [
    { title: 'Verified Content', desc: 'Every resource reviewed by educators before publishing. No spam, only quality study material.', emoji: '✅' },
    { title: 'Instant Download', desc: 'Find and download PDFs in one click. No sign-up needed to browse resources.', emoji: '⚡' },
    { title: 'All Subjects', desc: 'BCA, B.Tech CSE, B.Tech IT, MCA — every semester and subject fully covered.', emoji: '📚' },
    { title: '10 Years PYQs', desc: 'Practice with a decade of previous year questions complete with detailed solutions.', emoji: '🎯' },
    { title: 'Growing Community', desc: 'Join 5000+ students. Ask questions, share notes and grow together.', emoji: '👥' },
    { title: '100% Free', desc: 'No subscriptions, no paywalls. Everything is completely free for all AKTU students.', emoji: '🎁' },
  ]

  return (
    <div style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif", background: '#fff', minHeight: '100vh' }}>

      {/* ── NAVBAR ── */}
      <nav className="navbar" style={{ padding: '0 1rem' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          {/* Logo */}
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
              🎓
            </div>
            <span style={{ fontSize: 20, fontWeight: 800, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              CampusDesk
            </span>
          </Link>

          {/* Nav links */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 32, fontSize: 14, fontWeight: 500 }}>
            <Link href="/notes" style={{ color: '#475569', textDecoration: 'none' }}>Notes</Link>
            <Link href="/pyqs" style={{ color: '#475569', textDecoration: 'none' }}>PYQs</Link>
            <Link href="/syllabus" style={{ color: '#475569', textDecoration: 'none' }}>Syllabus</Link>
            <Link href="/sign-in" style={{ color: '#475569', textDecoration: 'none' }}>Sign In</Link>
            <Link href="/sign-up" style={{
              padding: '8px 20px', borderRadius: 10,
              background: 'linear-gradient(135deg,#2563eb,#4f46e5)',
              color: '#fff', fontWeight: 700, fontSize: 14,
              textDecoration: 'none',
              boxShadow: '0 2px 12px rgba(37,99,235,0.3)'
            }}>
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section style={{
        position: 'relative',
        paddingTop: 120, paddingBottom: 100,
        background: 'linear-gradient(145deg, #eff6ff 0%, #eef2ff 50%, #f5f3ff 100%)',
        overflow: 'hidden'
      }}>
        {/* Blobs */}
        <div style={{ position: 'absolute', top: 60, left: -60, width: 400, height: 400, borderRadius: '50%', background: 'rgba(99,102,241,0.12)', filter: 'blur(80px)' }} />
        <div style={{ position: 'absolute', top: 100, right: -80, width: 500, height: 500, borderRadius: '50%', background: 'rgba(37,99,235,0.1)', filter: 'blur(80px)' }} />
        <div style={{ position: 'absolute', bottom: -50, left: '40%', width: 350, height: 350, borderRadius: '50%', background: 'rgba(124,58,237,0.1)', filter: 'blur(80px)' }} />

        <div style={{ position: 'relative', maxWidth: 900, margin: '0 auto', padding: '0 1.5rem', textAlign: 'center' }}>
          {/* Badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '6px 18px', borderRadius: 999,
            background: 'rgba(37,99,235,0.1)', color: '#2563eb',
            fontSize: 13, fontWeight: 600, marginBottom: 24
          }}>
            ⚡ AKTU's #1 Student Resource Platform
          </div>

          {/* Headline */}
          <h1 style={{
            fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
            fontWeight: 900, lineHeight: 1.1, marginBottom: 24,
            color: '#0f172a', letterSpacing: '-0.03em'
          }}>
            Study Smarter,{' '}
            <span style={{
              background: 'linear-gradient(135deg,#2563eb 0%,#7c3aed 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>
              Score Higher
            </span>
          </h1>

          <p style={{ fontSize: 20, color: '#64748b', maxWidth: 600, margin: '0 auto 40px', lineHeight: 1.7 }}>
            Access thousands of notes, PYQs, solved papers and syllabus — all free for every AKTU student.
          </p>

          {/* Search bar */}
          <div style={{
            maxWidth: 620, margin: '0 auto 40px',
            display: 'flex', alignItems: 'center', gap: 8,
            background: '#fff', borderRadius: 16, padding: 8,
            boxShadow: '0 8px 40px rgba(0,0,0,0.1)', border: '1.5px solid #e2e8f0'
          }}>
            <span style={{ padding: '0 8px', fontSize: 20 }}>🔍</span>
            <input
              type="text"
              placeholder="Search notes, PYQs, subjects..."
              style={{
                flex: 1, border: 'none', outline: 'none',
                fontSize: 16, color: '#374151', background: 'transparent',
                padding: '8px 4px'
              }}
            />
            <button style={{
              padding: '12px 28px',
              background: 'linear-gradient(135deg,#2563eb,#4f46e5)',
              color: '#fff', fontWeight: 700, fontSize: 15,
              border: 'none', borderRadius: 10, cursor: 'pointer',
              boxShadow: '0 2px 12px rgba(37,99,235,0.3)', whiteSpace: 'nowrap'
            }}>
              Search
            </button>
          </div>

          {/* CTA buttons */}
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 48 }}>
            <Link href="/notes" style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '14px 32px', borderRadius: 14,
              background: 'linear-gradient(135deg,#2563eb,#4f46e5)',
              color: '#fff', fontWeight: 700, fontSize: 16, textDecoration: 'none',
              boxShadow: '0 4px 20px rgba(37,99,235,0.35)'
            }}>
              📖 Browse Notes →
            </Link>
            <Link href="/sign-up" style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '14px 32px', borderRadius: 14,
              background: '#fff', color: '#1e293b',
              fontWeight: 600, fontSize: 16, textDecoration: 'none',
              border: '1.5px solid #e2e8f0',
              boxShadow: '0 2px 10px rgba(0,0,0,0.07)'
            }}>
              ⭐ Join Free Today
            </Link>
          </div>

          {/* Trust badges */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 24, fontSize: 14, color: '#64748b', fontWeight: 500 }}>
            {['✅ 100% Free', '✅ Verified Content', '✅ 5000+ Students', '✅ All AKTU Courses'].map(b => (
              <span key={b}>{b}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <section style={{ background: 'linear-gradient(135deg,#2563eb 0%,#4f46e5 60%,#7c3aed 100%)', padding: '56px 1.5rem' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 32 }}>
          {[
            { n: '5,000+', l: 'Active Students', e: '👩‍🎓' },
            { n: '1,200+', l: 'Resources', e: '📚' },
            { n: '50,000+', l: 'Downloads', e: '⬇️' },
            { n: '98%', l: 'Success Rate', e: '🏆' },
          ].map(s => (
            <div key={s.l} style={{ textAlign: 'center', color: '#fff' }}>
              <div style={{ fontSize: 36, marginBottom: 4 }}>{s.e}</div>
              <div style={{ fontSize: 36, fontWeight: 900, lineHeight: 1 }}>{s.n}</div>
              <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)', marginTop: 6, fontWeight: 500 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── RESOURCE TYPES ── */}
      <section style={{ padding: '80px 1.5rem', background: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '6px 18px', borderRadius: 999,
              background: '#eef2ff', color: '#4f46e5',
              fontSize: 13, fontWeight: 600, marginBottom: 16
            }}>
              📚 Study Resources
            </div>
            <h2 style={{ fontSize: 'clamp(1.8rem,4vw,2.75rem)', fontWeight: 900, color: '#0f172a', margin: 0 }}>
              Everything You Need
            </h2>
            <p style={{ marginTop: 12, fontSize: 18, color: '#64748b' }}>
              All study materials organised by type. Find what you need in seconds.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 24 }}>
            {(resourceTypes && resourceTypes.length > 0 ? resourceTypes : staticResources).map((item: any, i: number) => (
              <Link href={`/${item.slug || 'notes'}`} key={item.id || i}
                style={{ textDecoration: 'none', display: 'block' }}
                className="resource-card card-hover">
                <div style={{
                  width: 56, height: 56, borderRadius: 16,
                  background: gradients[i % gradients.length],
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 24, marginBottom: 20,
                  boxShadow: '0 4px 16px rgba(0,0,0,0.15)'
                }}>
                  {['📝', '❓', '📋', '✅', '🧪', '📖'][i % 6]}
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>
                  {item.name}
                </h3>
                <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.6, marginBottom: 16 }}>
                  {item.description || item.desc || 'Access study materials for all subjects'}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#4f46e5', fontSize: 14, fontWeight: 700 }}>
                  Explore →
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── COURSES ── */}
      <section style={{ padding: '80px 1.5rem', background: '#f8fafc' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '6px 18px', borderRadius: 999,
              background: '#ecfdf5', color: '#059669',
              fontSize: 13, fontWeight: 600, marginBottom: 16
            }}>
              🎓 Courses
            </div>
            <h2 style={{ fontSize: 'clamp(1.8rem,4vw,2.75rem)', fontWeight: 900, color: '#0f172a' }}>
              Pick Your Course
            </h2>
            <p style={{ marginTop: 12, fontSize: 18, color: '#64748b' }}>
              Resources for all major AKTU programmes
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 20 }}>
            {(courses && courses.length > 0 ? courses : staticCourses).map((c: any, i: number) => (
              <div key={c.id || i} className="card-hover" style={{
                background: '#fff', borderRadius: 20, overflow: 'hidden',
                border: '1.5px solid #f1f5f9',
                boxShadow: '0 2px 12px rgba(0,0,0,0.05)'
              }}>
                <div style={{ height: 6, background: gradients[i % gradients.length] }} />
                <div style={{ padding: 24 }}>
                  <div style={{
                    fontSize: 28, fontWeight: 900, marginBottom: 6,
                    background: gradients[i % gradients.length],
                    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
                  }}>
                    {c.code}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', marginBottom: 4 }}>{c.name}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>
                    {c.universities?.name || 'Dr. A.P.J. Abdul Kalam Technical University'}
                  </div>
                  <span style={{
                    display: 'inline-block', padding: '4px 12px', borderRadius: 999,
                    background: '#eff6ff', color: '#3b82f6',
                    fontSize: 12, fontWeight: 700
                  }}>
                    {c.duration_years ? `${c.duration_years} Years` : c.years}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section style={{ padding: '80px 1.5rem', background: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <h2 style={{ fontSize: 'clamp(1.8rem,4vw,2.75rem)', fontWeight: 900, color: '#0f172a' }}>
              Why Students Love CampusDesk
            </h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 24 }}>
            {features.map((f, i) => (
              <div key={i} className="card-hover" style={{
                padding: 28, borderRadius: 20,
                border: '1.5px solid #f1f5f9',
                background: '#fff',
                boxShadow: '0 2px 12px rgba(0,0,0,0.04)'
              }}>
                <div style={{
                  width: 52, height: 52, borderRadius: 14,
                  background: gradients[i % gradients.length],
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 24, marginBottom: 18,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.12)'
                }}>
                  {f.emoji}
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>{f.title}</h3>
                <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.65 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── RECENT RESOURCES ── */}
      {recentResources && recentResources.length > 0 && (
        <section style={{ padding: '80px 1.5rem', background: '#f8fafc' }}>
          <div style={{ maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40, flexWrap: 'wrap', gap: 16 }}>
              <div>
                <h2 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a' }}>Recently Added</h2>
                <p style={{ fontSize: 15, color: '#64748b', marginTop: 4 }}>Freshly uploaded study materials</p>
              </div>
              <Link href="/notes" style={{ color: '#4f46e5', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
                View All →
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
              {recentResources.map((r: any, i: number) => (
                <Link href={`/resources/${r.id}`} key={r.id}
                  style={{ textDecoration: 'none', display: 'block' }}
                  className="resource-card card-hover">
                  <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                      background: gradients[i % gradients.length],
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20
                    }}>
                      📄
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#4f46e5', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                        {r.resource_types?.name || 'Resource'}
                      </div>
                      <h4 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', lineHeight: 1.4, margin: 0,
                        overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as any }}>
                        {r.title}
                      </h4>
                    </div>
                  </div>
                  <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#94a3b8' }}>
                    <span>{r.subjects?.name || 'General'}</span>
                    <span style={{ color: '#4f46e5', fontWeight: 600 }}>Download ⬇</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── CTA ── */}
      <section style={{
        padding: '100px 1.5rem', textAlign: 'center',
        background: 'linear-gradient(135deg,#1e3a8a 0%,#4338ca 50%,#6d28d9 100%)',
        position: 'relative', overflow: 'hidden'
      }}>
        <div style={{ position: 'absolute', top: -60, left: -60, width: 350, height: 350, borderRadius: '50%', background: 'rgba(255,255,255,0.05)', filter: 'blur(40px)' }} />
        <div style={{ position: 'absolute', bottom: -80, right: -40, width: 450, height: 450, borderRadius: '50%', background: 'rgba(255,255,255,0.05)', filter: 'blur(40px)' }} />
        <div style={{ position: 'relative', maxWidth: 700, margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '6px 18px', borderRadius: 999,
            background: 'rgba(255,255,255,0.15)', color: '#fff',
            fontSize: 13, fontWeight: 600, marginBottom: 24
          }}>
            ⭐ Trusted by 5000+ AKTU students
          </div>
          <h2 style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', fontWeight: 900, color: '#fff', marginBottom: 20, lineHeight: 1.1 }}>
            Start Your Journey Today
          </h2>
          <p style={{ fontSize: 20, color: 'rgba(255,255,255,0.75)', marginBottom: 44, lineHeight: 1.6 }}>
            Join thousands of AKTU students already using CampusDesk to ace their exams.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/sign-up" style={{
              padding: '16px 40px', borderRadius: 14,
              background: '#fff', color: '#3b82f6',
              fontWeight: 800, fontSize: 16, textDecoration: 'none',
              boxShadow: '0 8px 32px rgba(0,0,0,0.2)'
            }}>
              🚀 Create Free Account
            </Link>
            <Link href="/notes" style={{
              padding: '16px 40px', borderRadius: 14,
              background: 'rgba(255,255,255,0.12)',
              color: '#fff', fontWeight: 700, fontSize: 16, textDecoration: 'none',
              border: '1.5px solid rgba(255,255,255,0.25)',
              backdropFilter: 'blur(8px)'
            }}>
              📚 Browse Resources
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{ background: '#0f172a', padding: '64px 1.5rem 32px', color: '#94a3b8' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 40, marginBottom: 48 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
                  🎓
                </div>
                <span style={{ color: '#fff', fontWeight: 800, fontSize: 18 }}>CampusDesk</span>
              </div>
              <p style={{ fontSize: 14, lineHeight: 1.7 }}>Your complete AKTU academic resource hub. Free for every student.</p>
            </div>

            {[
              { title: 'Resources', links: [['Notes', '/notes'], ['PYQs', '/pyqs'], ['Syllabus', '/syllabus'], ['Solved Papers', '/solved-papers']] },
              { title: 'Company', links: [['About', '/about'], ['Contact', '/contact'], ['Privacy', '/privacy'], ['Terms', '/terms']] },
              { title: 'Account', links: [['Sign In', '/sign-in'], ['Sign Up', '/sign-up'], ['Dashboard', '/student'], ['Admin', '/admin']] },
            ].map(col => (
              <div key={col.title}>
                <h4 style={{ color: '#fff', fontWeight: 700, marginBottom: 16, fontSize: 15 }}>{col.title}</h4>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {col.links.map(([name, href]) => (
                    <li key={name}>
                      <Link href={href} style={{ color: '#94a3b8', textDecoration: 'none', fontSize: 14, transition: 'color 0.2s' }}
                        onMouseOver={(e) => (e.currentTarget.style.color = '#fff')}
                        onMouseOut={(e) => (e.currentTarget.style.color = '#94a3b8')}>
                        {name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid #1e293b', paddingTop: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, fontSize: 13 }}>
            <span>© {new Date().getFullYear()} CampusDesk. All rights reserved.</span>
            <span>Built for AKTU students ❤️</span>
          </div>
        </div>
      </footer>

    </div>
  )
}
