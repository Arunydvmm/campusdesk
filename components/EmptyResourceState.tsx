import ContentRequestForm from './ContentRequestForm'

// Empty-state for resource listing pages: "Coming Soon" + request form.
// Promises a 24-hour turnaround and notification when content is added.
export default function EmptyResourceState({ label, context }: { label: string; context?: string }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 20, padding: '44px 32px',
      border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
      maxWidth: 720, margin: '0 auto',
    }}>
      <div style={{ textAlign: 'center', marginBottom: 30 }}>
        <div style={{
          width: 72, height: 72, borderRadius: 20, margin: '0 auto 16px',
          background: 'linear-gradient(135deg,#fef3c7,#fde68a)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34,
        }}>🚧</div>
        <h3 style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', margin: '0 0 10px' }}>
          Coming Soon — {label}
        </h3>
        <p style={{ color: '#64748b', fontSize: 15, lineHeight: 1.6, maxWidth: 520, margin: '0 auto' }}>
          We&apos;re actively adding {label.toLowerCase()} to CampusDeskAKTU.
          Don&apos;t see what you need? <strong style={{ color: '#0f172a' }}>Request it below</strong> —
          we aim to upload within <strong style={{ color: '#0f172a' }}>24 hours</strong> and will
          notify you as soon as the content is live.
        </p>
      </div>
      <ContentRequestForm defaultDetails={context ? `Looking for ${context} — ` : undefined} />
    </div>
  )
}
