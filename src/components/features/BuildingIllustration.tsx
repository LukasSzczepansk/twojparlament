export function BuildingIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 320" fill="none" className={className} aria-hidden>
      <rect x="40" y="150" width="340" height="130" rx="4" stroke="var(--color-ink-300)" strokeWidth="1.5" />
      <path d="M60 150 L210 60 L360 150" stroke="var(--color-ink-300)" strokeWidth="1.5" fill="none" strokeLinejoin="round" />
      <rect x="196" y="30" width="28" height="34" rx="2" stroke="var(--color-ink-300)" strokeWidth="1.5" />
      <path d="M210 30 L200 14 H220 Z" stroke="var(--color-ink-300)" strokeWidth="1.5" strokeLinejoin="round" />
      {Array.from({ length: 9 }).map((_, i) => (
        <line key={i} x1={70 + i * 32} y1="170" x2={70 + i * 32} y2="280" stroke="var(--color-ink-200)" strokeWidth="1.5" />
      ))}
      <line x1="40" y1="280" x2="380" y2="280" stroke="var(--color-ink-300)" strokeWidth="1.5" />
      <rect x="188" y="220" width="44" height="60" stroke="var(--color-brand-500)" strokeWidth="2" />
      <circle cx="222" cy="250" r="2" fill="var(--color-brand-500)" />
    </svg>
  );
}
