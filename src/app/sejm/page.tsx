import type { Metadata } from "next";
import Link from "next/link";
import { formatDate, formatPct, truncate } from "@/lib/utils";
import { getParliamentOverview, getSejmComposition, listRecentVotings } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sejm", description: "Podstawowe dane o obecnej kadencji Sejmu RP." };

export default async function SejmPage() {
  const [overview, composition, votings] = await Promise.all([getParliamentOverview(), getSejmComposition(), listRecentVotings(5)]);
  const sorted = composition.sort((a, b) => b.seats - a.seats);

  return (
    <main className="container-page pb-14 pt-5 sm:pb-16 sm:pt-9">
      <header className="tp-page-header pt-0">
        <p className="eyebrow">Instytucja</p>
        <h1 className="tp-page-title mt-2">Sejm RP</h1>
        <p className="tp-page-lead">Podstawowe informacje o X kadencji i ostatniej aktywności.</p>
      </header>

      <dl className="grid grid-cols-2 border-y border-[var(--color-ink-200)] sm:grid-cols-3">
        <SejmStat label="Posłowie" value={overview.activePoliticians.toLocaleString("pl-PL")} />
        <SejmStat label="Średnia frekwencja" value={overview.averageAttendance !== null ? formatPct(overview.averageAttendance) : "—"} />
        <SejmStat label="Ostatnie głosowanie" value={overview.latestVoting?.votingNumber ? `nr ${overview.latestVoting.votingNumber}` : "—"} wide />
      </dl>

      <div className="mt-9 grid gap-9 sm:mt-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-12">
        <section>
          <div className="tp-section-head"><h2 className="tp-section-title">Skład Sejmu</h2><Link href="/partie" className="text-[11px] font-semibold text-[var(--color-action-700)] hover:underline">Wszystkie →</Link></div>
          <div>{sorted.map((p) => <div key={p.partyShortName ?? p.partyName ?? "n"} className="grid grid-cols-[minmax(0,1fr)_54px] gap-3 border-b border-[var(--color-ink-100)] py-3"><span className="flex min-w-0 items-center gap-2 text-[13px] text-[var(--color-ink-800)] sm:text-sm"><span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: p.partyColor ?? "#8b9198" }} /><span className="truncate">{p.partyShortName ?? p.partyName ?? "Niezrzeszeni"}</span></span><span className="tabular text-right text-sm font-semibold">{p.seats}</span></div>)}</div>
        </section>

        <section>
          <div className="tp-section-head"><h2 className="tp-section-title">Ostatnie głosowania</h2><Link href="/glosowania" className="text-[11px] font-semibold text-[var(--color-action-700)] hover:underline">Wszystkie →</Link></div>
          <div>{votings.map((v) => <Link key={v.id} href={`/glosowanie/${encodeURIComponent(v.id)}`} className="grid gap-1 border-b border-[var(--color-ink-100)] py-3.5 transition-colors hover:bg-[var(--color-paper-50)] sm:grid-cols-[105px_1fr] sm:gap-2"><span className="text-[10px] text-[var(--color-ink-400)] sm:text-xs">{formatDate(v.date)}</span><span className="text-[13px] leading-5 text-[var(--color-ink-800)] sm:text-sm">{truncate(v.topic ?? v.title, 160)}</span></Link>)}</div>
        </section>
      </div>
    </main>
  );
}

function SejmStat({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return <div className={`${wide ? "col-span-2 sm:col-span-1" : ""} border-r border-b border-[var(--color-ink-100)] px-3 py-4 sm:border-b-0 sm:px-5 sm:py-5 sm:first:pl-0 sm:last:border-r-0`}><dt className="eyebrow">{label}</dt><dd className="tabular mt-1.5 text-[26px] font-semibold tracking-[-.04em] text-[var(--color-ink-950)] sm:mt-2 sm:text-[34px]">{value}</dd></div>;
}
