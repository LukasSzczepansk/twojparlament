import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, EmptyState } from "@/components/ui/primitives";
import { formatPct } from "@/lib/utils";
import { getPartyRanking, getRanking } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Odpowiedzi na pytania", description: "Statystyki odpowiedzi posłów na publiczne pytania użytkowników TwojParlament." };

export default async function RankingPage() {
  const [rows, parties] = await Promise.all([getRanking(), getPartyRanking()]);
  return (
    <main className="container-page pb-14 pt-5 sm:pb-16 sm:pt-9">
      <header className="tp-page-header pt-0"><p className="eyebrow">Publiczne pytania</p><h1 className="tp-page-title mt-2">Odpowiedzi posłów</h1><p className="tp-page-lead">Statystyka dotyczy wyłącznie pytań opublikowanych w TwójParlament. Nie jest oceną działalności parlamentarnej.</p></header>
      <div className="mt-8 grid gap-9 sm:mt-10 lg:grid-cols-[1.15fr_.85fr] lg:gap-12">
        <section><div className="tp-section-head"><h2 className="tp-section-title">Posłowie</h2></div>{rows.length ? <div>{rows.map((r, i) => <Link key={r.id} href={`/polityk/${r.slug}?tab=pytania`} className="grid grid-cols-[24px_minmax(0,1fr)_60px] items-center gap-2 border-b border-[var(--color-ink-100)] py-3 sm:grid-cols-[32px_minmax(0,1fr)_90px_90px] sm:gap-3"><span className="tabular text-[10px] text-[var(--color-ink-400)] sm:text-xs">{i + 1}</span><div className="flex min-w-0 items-center gap-2.5 sm:gap-3"><Avatar src={r.photoUrl} name={r.fullName} size={36} /><div className="min-w-0"><p className="truncate text-[13px] font-semibold text-[var(--color-ink-900)] sm:text-sm">{r.fullName}</p><p className="text-[10px] text-[var(--color-ink-400)] sm:text-xs">{r.partyShortName ?? "Niezrzeszony"}</p></div></div><span className="hidden tabular text-right text-sm sm:block">{r.answered}/{r.total}</span><span className="tabular text-right text-[13px] font-semibold sm:text-sm">{formatPct(r.pct)}</span></Link>)}</div> : <EmptyState title="Za mało danych do rankingu." description="Ranking pojawi się, gdy odpowiednia liczba posłów otrzyma wystarczająco dużo publicznych pytań." />}</section>
        <aside><div className="tp-section-head"><h2 className="tp-section-title">Kluby i koła</h2></div>{parties.length ? <div>{parties.map((p) => <div key={p.partyShortName ?? p.partyName ?? "n"} className="grid grid-cols-[1fr_70px] gap-3 border-b border-[var(--color-ink-100)] py-3"><span className="truncate text-[13px] text-[var(--color-ink-800)] sm:text-sm">{p.partyShortName ?? p.partyName ?? "Niezrzeszeni"}</span><span className="tabular text-right text-[13px] font-semibold sm:text-sm">{formatPct(p.pct)}</span></div>)}</div> : <EmptyState title="Brak danych klubowych." description="Statystyki pojawią się wraz z pierwszymi pytaniami i odpowiedziami." />}</aside>
      </div>
    </main>
  );
}
