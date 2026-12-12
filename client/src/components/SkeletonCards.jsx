/** Animated skeleton placeholder cards shown while data loads. */
export default function SkeletonCards({ count = 4 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div className="skeleton-card" key={i}>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <div className="skeleton sk-badge" />
            <div className="skeleton sk-badge" style={{ width: 50 }} />
          </div>
          <div className={`skeleton sk-line sk-line-${i % 2 === 0 ? 'long' : 'med'}`} />
          <div className="skeleton sk-line sk-line-med" style={{ marginTop: 6 }} />
          <div className="skeleton sk-line sk-line-short" style={{ marginTop: 10, height: 11 }} />
        </div>
      ))}
    </>
  );
}
