export default function Loading() {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {/* Nav skeleton */}
      <div style={{ height: 64, background: '#fff', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', padding: '0 24px', gap: 24 }}>
        <div className="cd-skeleton" style={{ width: 140, height: 20, borderRadius: 8 }} />
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 24 }}>
          {[80, 64, 64, 72].map((w, i) => <div key={i} className="cd-skeleton" style={{ width: w, height: 14, borderRadius: 6 }} />)}
        </div>
      </div>
      {/* Hero skeleton */}
      <div style={{ height: 380, background: 'linear-gradient(135deg,#eff6ff,#eef2ff)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <div className="cd-skeleton" style={{ width: '60%', maxWidth: 480, height: 40, borderRadius: 10 }} />
        <div className="cd-skeleton" style={{ width: '45%', maxWidth: 380, height: 18, borderRadius: 8 }} />
        <div className="cd-skeleton" style={{ width: '55%', maxWidth: 420, height: 48, borderRadius: 12 }} />
      </div>
      {/* Card grid skeleton */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
        {[0, 1, 2, 3, 4, 5].map(i => (
          <div key={i} style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 20 }}>
            <div className="cd-skeleton" style={{ height: 4, borderRadius: 4, marginBottom: 16 }} />
            <div className="cd-skeleton" style={{ width: '40%', height: 12, borderRadius: 6, marginBottom: 10 }} />
            <div className="cd-skeleton" style={{ width: '85%', height: 18, borderRadius: 8, marginBottom: 8 }} />
            <div className="cd-skeleton" style={{ width: '60%', height: 14, borderRadius: 6 }} />
          </div>
        ))}
      </div>
      <style>{`@keyframes cdshimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}.cd-skeleton{background:linear-gradient(90deg,#e2e8f0 25%,#f1f5f9 50%,#e2e8f0 75%);background-size:800px 100%;animation:cdshimmer 1.4s infinite linear}`}</style>
    </div>
  )
}
