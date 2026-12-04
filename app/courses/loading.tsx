export default function Loading() {
  const G = ['linear-gradient(135deg,#2563eb,#4f46e5)','linear-gradient(135deg,#059669,#0d9488)','linear-gradient(135deg,#7c3aed,#6d28d9)','linear-gradient(135deg,#f97316,#ef4444)']
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ background: 'linear-gradient(135deg,#2563eb,#4f46e5,#7c3aed)', padding: '56px 24px 48px', textAlign: 'center' }}>
        <div style={{ width: 200, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.2)', margin: '0 auto 16px' }} />
        <div style={{ width: 320, height: 20, borderRadius: 6, background: 'rgba(255,255,255,0.15)', margin: '0 auto' }} />
      </div>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 24 }}>
          {[1,2,3,4].map(i => (
            <div key={i} style={{ background: '#fff', borderRadius: 20, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
              <div style={{ height: 100, background: G[(i-1) % G.length], opacity: 0.3 }} />
              <div style={{ padding: 24 }}>
                <div style={{ height: 16, borderRadius: 6, background: 'linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite', marginBottom: 12 }} />
                <div style={{ height: 12, borderRadius: 4, background: 'linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite', width: '70%' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
