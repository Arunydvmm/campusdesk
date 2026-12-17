export const metadata = {
  title: 'About Us — CampusDeskAKTU',
  description: 'CampusDeskAKTU is a free academic resource platform for AKTU students. Learn about our mission to make quality study materials accessible to every student.',
}

import Link from 'next/link'

export default function AboutPage() {
  const steps = [
    { n: '1', t: 'Browse Courses',   d: 'Select your course — BCA, B.Tech CSE, B.Tech IT, MCA and more',       e: '🎓' },
    { n: '2', t: 'Pick Your Semester', d: 'Choose the semester you need study materials for',                   e: '📋' },
    { n: '3', t: 'Download & Study',  d: 'Download notes, PYQs, syllabus and study materials — all free',       e: '⬇️' },
  ]
  const offers = [
    { e: '📝', t: 'Study Notes',           d: 'Detailed lecture notes for every subject and unit' },
    { e: '❓', t: 'Previous Year Papers',  d: 'Last 10 years exam papers with solutions' },
    { e: '📋', t: 'Syllabus',             d: 'Complete syllabus for all AKTU programmes' },
    { e: '✅', t: 'Solved Papers',         d: 'Fully solved previous year question papers' },
    { e: '🧪', t: 'Lab Manuals',          d: 'Practical experiments and lab work guides' },
    { e: '📖', t: 'Reference Books',       d: 'Extra reading material and reference books' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {/* Hero */}
      <div style={{ background: 'linear-gradient(135deg,#2563eb,#4f46e5,#7c3aed)', padding: '64px 24px', color: '#fff', textAlign: 'center' }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.7)', marginBottom: 16 }}>
            <Link href="/" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>Home</Link> › About
          </div>
          <h1 style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', fontWeight: 900, margin: '0 0 20px' }}>About CampusDeskAKTU</h1>
          <p style={{ fontSize: 20, color: 'rgba(255,255,255,0.85)', maxWidth: 600, margin: '0 auto' }}>
            Making quality academic resources accessible to every AKTU student — completely free.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '56px 24px' }}>
        {/* Mission */}
        <div style={{ background: '#fff', borderRadius: 20, padding: '36px 40px', border: '1.5px solid #f1f5f9', marginBottom: 40, boxShadow: '0 2px 12px rgba(0,0,0,0.05)', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎯</div>
          <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginBottom: 12 }}>Our Mission</h2>
          <p style={{ fontSize: 17, color: '#475569', lineHeight: 1.7, maxWidth: 600, margin: '0 auto' }}>
            CampusDeskAKTU was created with one goal — to make quality study materials available to every AKTU student, regardless of their background. We believe every student deserves access to the best resources for exam preparation.
          </p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 16, marginBottom: 48 }}>
          {[['5,000+','Active Students','👩‍🎓','#3b82f6'],['1,200+','Resources','📚','#8b5cf6'],['50,000+','Downloads','⬇️','#10b981'],['100%','Free','🎁','#f97316']].map(([n,l,e,c]) => (
            <div key={l} style={{ background: '#fff', borderRadius: 16, padding: 24, textAlign: 'center', border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{e}</div>
              <div style={{ fontSize: 28, fontWeight: 900, color: c }}>{n}</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{l}</div>
            </div>
          ))}
        </div>

        {/* How it works */}
        <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginBottom: 24, textAlign: 'center' }}>How It Works</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(250px,1fr))', gap: 20, marginBottom: 48 }}>
          {steps.map(s => (
            <div key={s.n} style={{ background: '#fff', borderRadius: 16, padding: 28, border: '1.5px solid #f1f5f9', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              <div style={{ width: 48, height: 48, borderRadius: 999, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 900, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>{s.n}</div>
              <div style={{ fontSize: 24, marginBottom: 8 }}>{s.e}</div>
              <h3 style={{ fontWeight: 800, color: '#0f172a', marginBottom: 8, fontSize: 16 }}>{s.t}</h3>
              <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.5 }}>{s.d}</p>
            </div>
          ))}
        </div>

        {/* What we offer */}
        <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginBottom: 24, textAlign: 'center' }}>What We Offer</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16, marginBottom: 48 }}>
          {offers.map(o => (
            <div key={o.t} style={{ background: '#fff', borderRadius: 14, padding: '20px 24px', border: '1.5px solid #f1f5f9', display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 28, flexShrink: 0 }}>{o.e}</span>
              <div>
                <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{o.t}</div>
                <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>{o.d}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Disclaimer */}
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 14, padding: '20px 24px', marginBottom: 32, fontSize: 14, color: '#92400e' }}>
          <strong>📌 Disclaimer:</strong> CampusDeskAKTU is an independent student resource platform and is not officially affiliated with Dr. A.P.J. Abdul Kalam Technical University (AKTU). All trademarks belong to their respective owners.
        </div>

        <div style={{ textAlign: 'center' }}>
          <Link href="/courses" style={{ display: 'inline-block', padding: '14px 36px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 12, fontWeight: 700, textDecoration: 'none', fontSize: 16 }}>
            Browse Study Materials →
          </Link>
        </div>
      </div>
    </div>
  )
}
