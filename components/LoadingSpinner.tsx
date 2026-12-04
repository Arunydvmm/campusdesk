interface Props {
  size?: 'sm' | 'md' | 'lg'
  color?: string
  label?: string
}

const sizeMap = { sm: 20, md: 32, lg: 48 }

export default function LoadingSpinner({ size = 'md', color = '#2563eb', label }: Props) {
  const px = sizeMap[size]

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div
        className="animate-spin"
        style={{
          width: px,
          height: px,
          borderRadius: '50%',
          border: `${Math.max(2, px / 10)}px solid #e2e8f0`,
          borderTopColor: color,
        }}
      />
      {label && (
        <span style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>{label}</span>
      )}
    </div>
  )
}
