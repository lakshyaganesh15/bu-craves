export function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-display text-[1.35rem] font-bold tracking-tight ${className}`}>
      <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true">
        <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F5784D" /><stop offset="1" stopColor="#D24A20" /></linearGradient></defs>
        <rect width="32" height="32" rx="10" fill="url(#lg)" />
        <path d="M8 17h16a8 8 0 0 1-16 0z" fill="#FFF8F0" />
        <path d="M16 5.5c1.6 2.1.9 3.6 0 4.9M11.5 7.5c1.1 1.6.5 2.8 0 3.7M20.5 7.5c1.1 1.6.5 2.8 0 3.7" stroke="#FFF8F0" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        <circle cx="23.5" cy="8.5" r="2.2" fill="#F5B942" />
      </svg>
      <span className={light ? "text-white" : ""}>BU <span className="text-brand">Craves</span></span>
    </span>
  );
}
