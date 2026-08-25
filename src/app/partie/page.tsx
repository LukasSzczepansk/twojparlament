import type { Metadata } from "next";
import Link from "next/link";
import { getSejmComposition } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Partie i kluby", description: "Kluby i koła reprezentowane w Sejmie RP." };

export default async function PartiesPage() {
  const parties = (await getSejmComposition()).sort((a, b) => b.seats - a.seats);
  const total = parties.reduce((sum, p) => sum + p.seats, 0);

  return (
    <main className="container-page pb-14 pt-5 sm:pb-16 sm:pt-9">
      <header className="tp-page-header pt-0">
        <p className="eyebrow">Sejm RP · X kadencja</p>
        <h1 className="tp-page-title mt-2">Partie i kluby</h1>
        <p className="tp-page-lead">Aktualny podział mandatów według klubów i kół poselskich.</p>
      </header>

      <div className="border-t border-[var(--color-ink-200)]">
        {parties.map((p) => (
          <Link key={p.partyShortName ?? p.partyName ?? "niezrzeszeni"} href={p.partySlug ? `/politycy?partia=${p.partySlug}` : "/politycy"} className="grid grid-cols-[minmax(0,1fr)_76px_18px] items-center gap-3 border-b border-[var(--color-ink-100)] py-4 transition-colors hover:bg-[var(--color-paper-50)] sm:grid-cols-[minmax(0,1fr)_110px_28px] sm:gap-4 sm:px-2">
            <div className="flex min-w-0 items-center gap-3">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.partyColor ?? "#8b9198" }} />
              <div className="min-w-0"><p className="truncate text-[14px] font-semibold text-[var(--color-ink-900)] sm:text-[15px]">{p.partyName ?? p.partyShortName ?? "Niezrzeszeni"}</p>{p.partyShortName && p.partyShortName !== p.partyName ? <p className="mt-0.5 text-[10px] text-[var(--color-ink-400)] sm:text-xs">{p.partyShortName}</p> : null}</div>
            </div>
            <div className="text-right"><div><span className="tabular text-[18px] font-semibold text-[var(--color-ink-950)] sm:text-[20px]">{p.seats}</span><span className="ml-1 hidden text-xs text-[var(--color-ink-400)] sm:inline">posłów</span></div><div className="mt-1 h-1 bg-[var(--color-ink-100)]"><span className="block h-full" style={{ width: `${total ? (p.seats / total) * 100 : 0}%`, backgroundColor: p.partyColor ?? "#8b9198" }} /></div></div>
            <span className="text-[var(--color-ink-400)]">→</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
