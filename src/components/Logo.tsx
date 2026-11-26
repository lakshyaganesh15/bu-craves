export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-bold tracking-tight ${className}`}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="10" fill="#E85D32" />
        <path d="M9 17h14a7 7 0 0 1-14 0z" fill="#FFF8F0" />
        <path d="M16 6c1.5 2 .8 3.4 0 4.6M12 8c1 1.5.5 2.6 0 3.5M20 8c1 1.5.5 2.6 0 3.5" stroke="#FFF8F0" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </svg>
      <span>BU <span className="text-brand">Craves</span></span>
    </span>
  );
}
