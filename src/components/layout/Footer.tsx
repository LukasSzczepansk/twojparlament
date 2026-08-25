import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-[var(--color-ink-100)] bg-[var(--color-paper-50)] sm:mt-16">
      <div className="container-page grid gap-7 py-8 sm:grid-cols-2 sm:gap-9 sm:py-10 lg:grid-cols-[1.35fr_.65fr_.65fr_.75fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-3 max-w-[390px] text-[11px] leading-5 text-[var(--color-ink-500)] sm:text-[12px]">Niezależny serwis prezentujący publiczne dane o pracy Sejmu i pytania obywateli do posłów.</p>
        </div>
        <FooterGroup title="Serwis" links={[["/politycy","Posłowie"],["/glosowania","Głosowania"],["/pytania","Pytania"],["/partie","Partie"],["/sejm","Sejm"]]} />
        <FooterGroup title="Informacje" links={[["/o-projekcie","O nas"],["/o-projekcie","Metodologia"],["/o-projekcie","Źródła danych"],["/o-projekcie","Prywatność"]]} />
        <div className="border-t border-[var(--color-ink-100)] pt-5 sm:border-0 sm:pt-0">
          <p className="text-[12px] font-semibold text-[var(--color-ink-900)]">Dane</p>
          <p className="mt-2 text-[11px] leading-5 text-[var(--color-ink-500)] sm:mt-3 sm:text-[12px]">Źródła publiczne: Sejm RP i PKW.</p>
        </div>
      </div>
      <div className="border-t border-[var(--color-ink-100)] py-4">
        <div className="container-page flex flex-col gap-1.5 text-[10px] leading-4 text-[var(--color-ink-400)] sm:flex-row sm:justify-between sm:text-[11px]">
          <span>© {new Date().getFullYear()} TwojParlament.pl</span>
          <span>Dane parlamentarne aktualizowane na podstawie oficjalnych źródeł.</span>
        </div>
      </div>
    </footer>
  );
}

function FooterGroup({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav>
      <p className="text-[12px] font-semibold text-[var(--color-ink-900)]">{title}</p>
      <div className="mt-2 flex flex-col sm:mt-3">
        {links.map(([href, label]) => <Link key={`${href}-${label}`} href={href} className="flex min-h-8 items-center text-[12px] text-[var(--color-ink-500)] hover:text-[var(--color-ink-950)]">{label}</Link>)}
      </div>
    </nav>
  );
}
