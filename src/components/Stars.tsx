const STAR = "M12 2.5l2.94 6.1 6.56.9-4.8 4.6 1.2 6.6L12 17.5 6.1 20.7l1.2-6.6-4.8-4.6 6.56-.9L12 2.5z";

function Row({ size, color }: { size: number; color: string }) {
  return (
    <span className="flex" style={{ color }}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className="shrink-0" aria-hidden="true">
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}

/** Read-only star display with fractional fill. */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className="relative inline-block align-middle" style={{ width: size * 5, height: size }} role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      <span className="absolute inset-0"><Row size={size} color="#e8dfd2" /></span>
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}><Row size={size} color="#F2BF55" /></span>
    </span>
  );
}
