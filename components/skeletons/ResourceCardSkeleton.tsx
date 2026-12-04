interface Props {
  count?: number
}

export default function ResourceCardSkeleton({ count = 6 }: Props) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          style={{
            background: '#fff',
            borderRadius: 16,
            border: '1.5px solid #f1f5f9',
            padding: 24,
            overflow: 'hidden',
          }}
        >
          {/* Icon placeholder */}
          <div
            className="skeleton"
            style={{ width: 48, height: 48, borderRadius: 12, marginBottom: 16 }}
          />
          {/* Title bar */}
          <div
            className="skeleton"
            style={{ width: '70%', height: 18, marginBottom: 10 }}
          />
          {/* Description bars */}
          <div
            className="skeleton"
            style={{ width: '100%', height: 13, marginBottom: 6 }}
          />
          <div
            className="skeleton"
            style={{ width: '85%', height: 13, marginBottom: 16 }}
          />
          {/* Link placeholder */}
          <div
            className="skeleton"
            style={{ width: '40%', height: 13 }}
          />
        </div>
      ))}
    </>
  )
}
