import ResourceCardSkeleton from './ResourceCardSkeleton'

export default function PageSkeleton() {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {/* Header skeleton */}
      <div style={{ background: '#f1f5f9', padding: '48px 24px 40px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div className="skeleton" style={{ width: 80, height: 14, marginBottom: 16 }} />
          <div className="skeleton" style={{ width: '40%', height: 36, marginBottom: 12 }} />
          <div className="skeleton" style={{ width: '60%', height: 16 }} />
        </div>
      </div>

      {/* Grid skeleton */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))',
            gap: 20,
          }}
        >
          <ResourceCardSkeleton count={6} />
        </div>
      </div>
    </div>
  )
}
