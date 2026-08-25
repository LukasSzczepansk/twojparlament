import Link from "next/link";

/**
 * TwójParlament brand mark.
 *
 * The geometry deliberately references a public institution / parliament
 * building without turning the logo into a literal illustration. The single
 * red centre pillar is the only decorative accent.
 */
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M4.5 10.25 16 4.75l11.5 5.5"
        stroke="currentColor"
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.25 12.25h19.5M5 25.75h22"
        stroke="currentColor"
        strokeWidth="2.15"
        strokeLinecap="round"
      />
      <path
        d="M8.5 13.25v10.5M12.25 13.25v10.5M19.75 13.25v10.5M23.5 13.25v10.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        opacity=".86"
      />
      <path
        d="M16 13.25v10.5"
        stroke="var(--color-action-700)"
        strokeWidth="2.55"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`group inline-flex items-center gap-2.5 text-[var(--color-ink-950)] ${className ?? ""}`}
      aria-label="Twój Parlament — strona główna"
    >
      <LogoMark className="h-[26px] w-[26px] shrink-0 text-[var(--color-brand-950)] transition-colors duration-150 group-hover:text-[var(--color-brand-800)]" />
      <span className="whitespace-nowrap text-[14px] font-[720] uppercase tracking-[-0.035em] sm:text-[14.5px]">
        Twój Parlament
      </span>
    </Link>
  );
}
