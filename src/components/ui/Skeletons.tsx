export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="product-grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div className="skeleton-card" key={index}>
          <div className="skeleton" />
          <div className="lines">
            <div className="skeleton" style={{ width: '38%', height: 9 }} />
            <div className="skeleton" style={{ width: '86%' }} />
            <div className="skeleton" style={{ width: '58%', height: 16 }} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function BlockSkeleton({ height = 160 }: { height?: number }) {
  return <div className="skeleton" style={{ height, borderRadius: 'var(--radius-lg)' }} />
}
