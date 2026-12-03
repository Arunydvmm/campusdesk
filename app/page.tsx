import Link from 'next/link'

export const dynamic = 'force-dynamic'

// Fetch data safely — never crashes
async function getData() {
  try {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = await createClient()
    const [rt, cr, rr] = await Promise.allSettled([
      supabase.from('resource_types').select('id,name,slug,description').eq('is_active', true).limit(6),
      supabase.from('courses').select('id,name,code,duration_years,universities(name)').eq('is_active', true).limit(4),
      supabase.from('resources').select('id,title,resource_types(name),subjects(name)').eq('is_published', true).order('created_at', { ascending: false }).limit(6),
    ])
    return {
      resourceTypes: rt.status === 'fulfilled' ? (rt.value.data || []) : [],
      courses:       cr.status === 'fulfilled' ? (cr.value.data || []) : [],
      recent:        rr.status === 'fulfilled' ? (rr.value.data || []) : [],
    }
  } catch {
    return { resourceTypes: [], courses: [], recent: [] }
  }
}

export default async function HomePage() {
  const { resourceTypes, courses, recent } = await getData()

  const G = [
    'linear-gradient(135deg,#667eea,#764ba2)',
    'linear-gradient(135deg,#2563eb,#4f46e5)',
    'linear-gradient(135deg,#059669,#0d9488)',
    'linear-gradient(135deg,#f97316,#ef4444)',
    'linear-gradient(135deg,#ec4899,#f43f5e)',
    'linear-gradient(135deg,#7c3aed,#6d28d9)',
  ]

  const staticResources = [
    { id: '1', name: 'Notes',                    slug: 'notes',         description: 'Detailed lecture notes for every subject' },
    { id: '2', name: 'Previous Year Questions',  slug: 'pyqs',          description: 'Last 10 years exam papers with solutions' },
    { id: '3', name: 'Syllabus',                 slug: 'syllabus',      description: 'Complete syllabus for all AKTU programmes' },
    { id: '4', name: 'Solved Papers',            slug: 'solved-papers', description: 'Fully solved previous year question papers' },
    { id: '5', name: 'Lab Manuals',              slug: 'lab-manuals',   description: 'Practical experiments and lab work guides' },
    { id: '6', name: 'Reference Books',          slug: 'study-material',description: 'Extra reading material and reference books' },
  ]

  const staticCourses = [
    { id: '1', code: 'BCA',        name: 'Bachelor of Computer Applications', duration_years: 3 },
    { id: '2', code: 'B.Tech CSE', name: 'B.Tech Computer Science & Engineering', duration_years: 4 },
    { id: '3', code: 'B.Tech IT',  name: 'B.Tech Information Technology', duration_years: 4 },
    { id: '4', code: 'MCA',        name: 'Master of Computer Applications', duration_years: 2 },
  ]

  const displayResources = resourceTypes.length > 0 ? resourceTypes : staticResources
  const displayCourses   = courses.length > 0 ? courses : staticCourses
  const emojis = ['📝','❓','📋','✅','🧪','📖']

  const css = `
    .cd-nav { position:fixed;top:0;left:0;right:0;z-index:1000;background:rgba(255,255,255,0.9);backdrop-filter:blur(20px);border-bottom:1px solid #e2e8f0; }
    .cd-nav-inner { max-width:1200px;margin:0 auto;padding:0 24px;display:flex;align-items:center;justify-content:space-between;height:64px; }
    .cd-logo { display:flex;align-items:center;gap:10px;text-decoration:none; }
    .cd-logo-icon { width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#2563eb,#4f46e5);display:flex;align-items:center;justify-content:center;font-size:18px; }
    .cd-logo-text { font-size:20px;font-weight:800;background:linear-gradient(135deg,#2563eb,#4f46e5);-webkit-background-clip:text;-webkit-text-fill-color:transparent; }
    .cd-nav-links { display:flex;align-items:center;gap:28px;font-size:14px;font-weight:500; }
    .cd-nav-link { color:#475569;text-decoration:none; }
    .cd-btn-primary { padding:9px 20px;border-radius:10px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;font-weight:700;font-size:14px;text-decoration:none;box-shadow:0 2px 10px rgba(37,99,235,0.3); }
    .cd-hero { padding:120px 24px 80px;background:linear-gradient(145deg,#eff6ff,#eef2ff,#f5f3ff);position:relative;overflow:hidden; }
    .cd-hero-blob1 { position:absolute;top:40px;left:-40px;width:400px;height:400px;border-radius:50%;background:rgba(99,102,241,0.12);filter:blur(80px);pointer-events:none; }
    .cd-hero-blob2 { position:absolute;top:60px;right:-60px;width:500px;height:500px;border-radius:50%;background:rgba(37,99,235,0.1);filter:blur(80px);pointer-events:none; }
    .cd-hero-inner { position:relative;max-width:900px;margin:0 auto;text-align:center; }
    .cd-badge { display:inline-flex;align-items:center;gap:8px;padding:6px 18px;border-radius:999px;background:rgba(37,99,235,0.1);color:#2563eb;font-size:13px;font-weight:600;margin-bottom:24px; }
    .cd-h1 { font-size:clamp(2.2rem,6vw,4.5rem);font-weight:900;line-height:1.1;color:#0f172a;letter-spacing:-0.03em;margin-bottom:20px; }
    .cd-grad { background:linear-gradient(135deg,#2563eb,#7c3aed);-webkit-background-clip:text;-webkit-text-fill-color:transparent; }
    .cd-sub { font-size:19px;color:#64748b;max-width:580px;margin:0 auto 36px;line-height:1.7; }
    .cd-search-wrap { max-width:600px;margin:0 auto 36px;display:flex;align-items:center;gap:8px;background:#fff;border-radius:16px;padding:8px;box-shadow:0 8px 32px rgba(0,0,0,0.1);border:1.5px solid #e2e8f0; }
    .cd-search-input { flex:1;border:none;outline:none;font-size:15px;color:#374151;background:transparent;padding:8px 4px; }
    .cd-search-btn { padding:11px 24px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;font-weight:700;font-size:14px;border:none;border-radius:10px;cursor:pointer;white-space:nowrap; }
    .cd-ctas { display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin-bottom:40px; }
    .cd-cta-main { display:inline-flex;align-items:center;gap:8px;padding:14px 32px;border-radius:14px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;font-weight:700;font-size:16px;text-decoration:none;box-shadow:0 4px 20px rgba(37,99,235,0.35); }
    .cd-cta-sec { display:inline-flex;align-items:center;gap:8px;padding:14px 32px;border-radius:14px;background:#fff;color:#1e293b;font-weight:600;font-size:16px;text-decoration:none;border:1.5px solid #e2e8f0;box-shadow:0 2px 10px rgba(0,0,0,0.07); }
    .cd-trust { display:flex;flex-wrap:wrap;justify-content:center;gap:20px;font-size:14px;color:#64748b;font-weight:500; }
    .cd-stats { background:linear-gradient(135deg,#2563eb,#4f46e5,#7c3aed);padding:56px 24px; }
    .cd-stats-grid { max-width:900px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:32px;text-align:center;color:#fff; }
    .cd-stat-icon { font-size:32px;margin-bottom:6px; }
    .cd-stat-num { font-size:36px;font-weight:900;line-height:1; }
    .cd-stat-label { font-size:13px;color:rgba(255,255,255,0.75);margin-top:6px;font-weight:500; }
    .cd-section { padding:72px 24px; }
    .cd-section-bg { padding:72px 24px;background:#f8fafc; }
    .cd-section-inner { max-width:1200px;margin:0 auto; }
    .cd-section-head { text-align:center;margin-bottom:48px; }
    .cd-section-pill { display:inline-flex;align-items:center;gap:6px;padding:5px 16px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:14px; }
    .cd-section-h2 { font-size:clamp(1.75rem,4vw,2.75rem);font-weight:900;color:#0f172a;margin:0 0 12px; }
    .cd-section-p { font-size:17px;color:#64748b;max-width:500px;margin:0 auto; }
    .cd-grid-3 { display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:22px; }
    .cd-grid-4 { display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:20px; }
    .cd-rcard { position:relative;background:#fff;border-radius:20px;border:1.5px solid #f1f5f9;padding:24px;text-decoration:none;display:block;color:inherit;transition:transform .28s cubic-bezier(.4,0,.2,1),box-shadow .28s ease,border-color .2s; }
    .cd-rcard:hover { transform:translateY(-6px);box-shadow:0 20px 40px -8px rgba(0,0,0,0.12);border-color:#c7d2fe; }
    .cd-rcard-icon { width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:22px;margin-bottom:18px;box-shadow:0 4px 14px rgba(0,0,0,0.14); }
    .cd-rcard-title { font-size:17px;font-weight:800;color:#0f172a;margin-bottom:8px; }
    .cd-rcard-desc { font-size:13px;color:#64748b;line-height:1.6;margin-bottom:14px; }
    .cd-rcard-link { font-size:13px;font-weight:700;color:#4f46e5; }
    .cd-ccard { background:#fff;border-radius:18px;border:1.5px solid #f1f5f9;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.05);transition:transform .25s ease,box-shadow .25s ease; }
    .cd-ccard:hover { transform:translateY(-5px);box-shadow:0 16px 32px -8px rgba(0,0,0,0.12); }
    .cd-ccard-stripe { height:5px; }
    .cd-ccard-body { padding:22px; }
    .cd-ccard-code { font-size:24px;font-weight:900;margin-bottom:5px;-webkit-background-clip:text;-webkit-text-fill-color:transparent; }
    .cd-ccard-name { font-size:13px;font-weight:700;color:#1e293b;margin-bottom:3px; }
    .cd-ccard-uni { font-size:11px;color:#94a3b8;margin-bottom:14px; }
    .cd-ccard-pill { display:inline-block;padding:4px 10px;border-radius:999px;background:#eff6ff;color:#3b82f6;font-size:11px;font-weight:700; }
    .cd-feat-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:22px; }
    .cd-feat { padding:26px;border-radius:18px;border:1.5px solid #f1f5f9;background:#fff;transition:transform .25s,box-shadow .25s; }
    .cd-feat:hover { transform:translateY(-4px);box-shadow:0 14px 28px -6px rgba(0,0,0,0.1); }
    .cd-feat-icon { width:48px;height:48px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px;margin-bottom:16px;box-shadow:0 3px 12px rgba(0,0,0,0.12); }
    .cd-feat-title { font-size:16px;font-weight:800;color:#0f172a;margin-bottom:8px; }
    .cd-feat-desc { font-size:14px;color:#64748b;line-height:1.65; }
    .cd-recent-row { display:flex;justify-content:space-between;align-items:center;margin-bottom:36px;flex-wrap:wrap;gap:12px; }
    .cd-recent-h2 { font-size:26px;font-weight:900;color:#0f172a;margin:0; }
    .cd-recent-sub { font-size:14px;color:#64748b;margin:4px 0 0; }
    .cd-ritem { background:#fff;border-radius:16px;border:1.5px solid #f1f5f9;padding:18px;text-decoration:none;display:block;color:inherit;transition:transform .25s,box-shadow .25s; }
    .cd-ritem:hover { transform:translateY(-4px);box-shadow:0 12px 24px -6px rgba(0,0,0,0.1); }
    .cd-cta-section { padding:88px 24px;text-align:center;background:linear-gradient(135deg,#1e3a8a,#4338ca,#6d28d9);position:relative;overflow:hidden; }
    .cd-cta-blob1 { position:absolute;top:-60px;left:-60px;width:350px;height:350px;border-radius:50%;background:rgba(255,255,255,0.05);filter:blur(40px); }
    .cd-cta-blob2 { position:absolute;bottom:-80px;right:-40px;width:450px;height:450px;border-radius:50%;background:rgba(255,255,255,0.05);filter:blur(40px); }
    .cd-cta-inner { position:relative;max-width:680px;margin:0 auto; }
    .cd-cta-pill { display:inline-flex;align-items:center;gap:8px;padding:6px 18px;border-radius:999px;background:rgba(255,255,255,0.15);color:#fff;font-size:13px;font-weight:600;margin-bottom:22px; }
    .cd-cta-h2 { font-size:clamp(2rem,5vw,3.5rem);font-weight:900;color:#fff;margin-bottom:18px;line-height:1.1; }
    .cd-cta-sub { font-size:19px;color:rgba(255,255,255,0.75);margin-bottom:40px;line-height:1.6; }
    .cd-cta-btns { display:flex;gap:14px;justify-content:center;flex-wrap:wrap; }
    .cd-cta-btn1 { padding:15px 36px;border-radius:12px;background:#fff;color:#3b82f6;font-weight:800;font-size:16px;text-decoration:none;box-shadow:0 6px 24px rgba(0,0,0,0.2); }
    .cd-cta-btn2 { padding:15px 36px;border-radius:12px;background:rgba(255,255,255,0.12);color:#fff;font-weight:700;font-size:16px;text-decoration:none;border:1.5px solid rgba(255,255,255,0.25);backdrop-filter:blur(8px); }
    .cd-footer { background:#0f172a;padding:60px 24px 28px;color:#94a3b8; }
    .cd-footer-grid { max-width:1200px;margin:0 auto; }
    .cd-footer-cols { display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:36px;margin-bottom:44px; }
    .cd-footer-logo { display:flex;align-items:center;gap:10px;margin-bottom:14px; }
    .cd-footer-logo-icon { width:34px;height:34px;border-radius:9px;background:linear-gradient(135deg,#2563eb,#4f46e5);display:flex;align-items:center;justify-content:center;font-size:17px; }
    .cd-footer-logo-text { color:#fff;font-weight:800;font-size:17px; }
    .cd-footer-p { font-size:13px;line-height:1.7; }
    .cd-footer-h4 { color:#fff;font-weight:700;margin-bottom:14px;font-size:14px; }
    .cd-footer-ul { list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:9px; }
    .cd-footer-a { color:#94a3b8;text-decoration:none;font-size:13px;transition:color .15s; }
    .cd-footer-a:hover { color:#fff; }
    .cd-footer-bottom { max-width:1200px;margin:0 auto;padding-top:24px;border-top:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;font-size:13px; }
    @media(max-width:640px){
      .cd-nav-links { display:none; }
      .cd-h1 { font-size:2.2rem; }
    }
  `}

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />

      {/* NAVBAR */}
      <nav className="cd-nav">
        <div className="cd-nav-inner">
          <Link href="/" className="cd-logo">
            <div className="cd-logo-icon">🎓</div>
            <span className="cd-logo-text">CampusDesk</span>
          </Link>
          <div className="cd-nav-links">
            <Link href="/notes"    className="cd-nav-link">Notes</Link>
            <Link href="/pyqs"     className="cd-nav-link">PYQs</Link>
            <Link href="/syllabus" className="cd-nav-link">Syllabus</Link>
            <Link href="/sign-in"  className="cd-nav-link">Sign In</Link>
            <Link href="/sign-up"  className="cd-btn-primary">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="cd-hero">
        <div className="cd-hero-blob1" />
        <div className="cd-hero-blob2" />
        <div className="cd-hero-inner">
          <div className="cd-badge">⚡ AKTU's #1 Student Resource Platform</div>
          <h1 className="cd-h1">
            Study Smarter,{' '}
            <span className="cd-grad">Score Higher</span>
          </h1>
          <p className="cd-sub">
            Access thousands of notes, PYQs, solved papers and syllabus — all free for every AKTU student.
          </p>
          <div className="cd-search-wrap">
            <span style={{ padding: '0 8px', fontSize: 18 }}>🔍</span>
            <input className="cd-search-input" type="text" placeholder="Search notes, PYQs, subjects…" />
            <button className="cd-search-btn">Search</button>
          </div>
          <div className="cd-ctas">
            <Link href="/notes"   className="cd-cta-main">📖 Browse Notes →</Link>
            <Link href="/sign-up" className="cd-cta-sec">⭐ Join Free Today</Link>
          </div>
          <div className="cd-trust">
            <span>✅ 100% Free</span>
            <span>✅ Verified Content</span>
            <span>✅ 5000+ Students</span>
            <span>✅ All AKTU Courses</span>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="cd-stats">
        <div className="cd-stats-grid">
          {[['👩‍🎓','5,000+','Active Students'],['📚','1,200+','Resources'],['⬇️','50,000+','Downloads'],['🏆','98%','Success Rate']].map(([e,n,l]) => (
            <div key={l}>
              <div className="cd-stat-icon">{e}</div>
              <div className="cd-stat-num">{n}</div>
              <div className="cd-stat-label">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* RESOURCE TYPES */}
      <section className="cd-section">
        <div className="cd-section-inner">
          <div className="cd-section-head">
            <div className="cd-section-pill" style={{ background: '#eef2ff', color: '#4f46e5' }}>📚 Study Resources</div>
            <h2 className="cd-section-h2">Everything You Need</h2>
            <p className="cd-section-p">All study materials organised by type. Find what you need in seconds.</p>
          </div>
          <div className="cd-grid-3">
            {displayResources.map((r: any, i: number) => (
              <Link href={`/${r.slug || 'notes'}`} key={r.id} className="cd-rcard">
                <div className="cd-rcard-icon" style={{ background: G[i % G.length] }}>{emojis[i % emojis.length]}</div>
                <div className="cd-rcard-title">{r.name}</div>
                <div className="cd-rcard-desc">{r.description || 'Access study materials for all subjects'}</div>
                <div className="cd-rcard-link">Explore →</div>
              </Link>
            ))}
          </div>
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
          <div className="cd-grid-4">
            {displayCourses.map((c: any, i: number) => (
              <div key={c.id} className="cd-ccard">
                <div className="cd-ccard-stripe" style={{ background: G[i % G.length] }} />
                <div className="cd-ccard-body">
                  <div className="cd-ccard-code" style={{ background: G[i % G.length] }}>{c.code}</div>
                  <div className="cd-ccard-name">{c.name}</div>
                  <div className="cd-ccard-uni">{(c.universities as any)?.name || 'Dr. A.P.J. Abdul Kalam Technical University'}</div>
                  <span className="cd-ccard-pill">{c.duration_years} Years</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="cd-section">
        <div className="cd-section-inner">
          <div className="cd-section-head">
            <h2 className="cd-section-h2">Why Students Love CampusDesk</h2>
          </div>
          <div className="cd-feat-grid">
            {[
              { e:'✅', t:'Verified Content',  d:'Every resource reviewed by educators before publishing. No spam, only quality.',  g: G[0] },
              { e:'⚡', t:'Instant Download',  d:'Find and download PDFs in one click. No sign-up needed to browse.',              g: G[3] },
              { e:'📚', t:'All Subjects',      d:'BCA, B.Tech CSE, B.Tech IT, MCA — every semester and subject fully covered.',     g: G[2] },
              { e:'🎯', t:'10 Years PYQs',     d:'Practice with a decade of previous year questions with detailed solutions.',       g: G[4] },
              { e:'👥', t:'Growing Community', d:'Join 5000+ students. Ask questions, share notes and grow together.',               g: G[1] },
              { e:'🎁', t:'100% Free',         d:'No subscriptions, no paywalls. Everything is completely free for AKTU students.',  g: G[5] },
            ].map((f, i) => (
              <div key={i} className="cd-feat">
                <div className="cd-feat-icon" style={{ background: f.g }}>{f.e}</div>
                <div className="cd-feat-title">{f.t}</div>
                <div className="cd-feat-desc">{f.d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RECENT */}
      {recent.length > 0 && (
        <section className="cd-section-bg">
          <div className="cd-section-inner">
            <div className="cd-recent-row">
              <div>
                <h2 className="cd-recent-h2">📂 Recently Added</h2>
                <p className="cd-recent-sub">Freshly uploaded study materials</p>
              </div>
              <Link href="/notes" style={{ color: '#4f46e5', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>View All →</Link>
            </div>
            <div className="cd-grid-3">
              {recent.map((r: any, i: number) => (
                <Link href={`/resources/${r.id}`} key={r.id} className="cd-ritem">
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ width: 42, height: 42, borderRadius: 10, background: G[i % G.length], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>📄</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#4f46e5', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3 }}>
                        {(r.resource_types as any)?.name || 'Resource'}
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', lineHeight: 1.4, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as any }}>
                        {r.title}
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8' }}>
                    <span>{(r.subjects as any)?.name || 'General'}</span>
                    <span style={{ color: '#4f46e5', fontWeight: 600 }}>Download ⬇</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="cd-cta-section">
        <div className="cd-cta-blob1" /><div className="cd-cta-blob2" />
        <div className="cd-cta-inner">
          <div className="cd-cta-pill">⭐ Trusted by 5000+ AKTU students</div>
          <h2 className="cd-cta-h2">Start Your Journey Today</h2>
          <p className="cd-cta-sub">Join thousands of AKTU students already using CampusDesk to ace their exams.</p>
          <div className="cd-cta-btns">
            <Link href="/sign-up" className="cd-cta-btn1">🚀 Create Free Account</Link>
            <Link href="/notes"   className="cd-cta-btn2">📚 Browse Resources</Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="cd-footer">
        <div className="cd-footer-grid">
          <div className="cd-footer-cols">
            <div>
              <div className="cd-footer-logo">
                <div className="cd-footer-logo-icon">🎓</div>
                <span className="cd-footer-logo-text">CampusDesk</span>
              </div>
              <p className="cd-footer-p">Your complete AKTU academic resource hub. Free for every student.</p>
            </div>
            {[
              { title: 'Resources', links: [['Notes','/notes'],['PYQs','/pyqs'],['Syllabus','/syllabus'],['Solved Papers','/solved-papers']] },
              { title: 'Company',   links: [['About','/about'],['Contact','/contact'],['Privacy','/privacy'],['Terms','/terms']] },
              { title: 'Account',   links: [['Sign In','/sign-in'],['Sign Up','/sign-up'],['Dashboard','/student'],['Admin','/admin']] },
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
            <span>© {new Date().getFullYear()} CampusDesk. All rights reserved.</span>
            <span>Built for AKTU students ❤️</span>
          </div>
        </div>
      </footer>
    </>
  )
}
