import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/primitives";
import { formatDate, truncate } from "@/lib/utils";
import { listRecentVotings } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Głosowania", description: "Ostatnie głosowania w Sejmie RP — wyniki i głosy imienne posłów." };

export default async function VotingsPage() {
  const votings = await listRecentVotings(100);

  return (
    <main className="container-page pb-14 pt-5 sm:pb-16 sm:pt-9">
      <header className="tp-page-header pt-0">
        <p className="eyebrow">Sejm RP · X kadencja</p>
        <h1 className="tp-page-title mt-2">Głosowania</h1>
        <p className="tp-page-lead">Nad czym głosował Sejm, jaki był wynik i jak rozłożyły się głosy.</p>
      </header>

      {votings.length === 0 ? (
        <div className="mt-4"><EmptyState title="Brak zsynchronizowanych głosowań." description="Po kolejnej synchronizacji danych Sejmu głosowania pojawią się w tym miejscu." /></div>
      ) : (
        <div className="border-t border-[var(--color-ink-200)]">
          {votings.map((v) => {
            const outcome = v.majorityVotes !== null && v.majorityVotes !== undefined && v.yes !== null ? (v.yes >= v.majorityVotes ? "Przyjęto" : "Odrzucono") : null;
            return (
              <Link key={v.id} href={`/glosowanie/${encodeURIComponent(v.id)}`} className="block border-b border-[var(--color-ink-100)] py-4 transition-colors hover:bg-[var(--color-paper-50)] sm:grid sm:grid-cols-[145px_minmax(0,1fr)_230px_82px] sm:items-start sm:gap-4 sm:px-2 sm:py-5">
                <div className="flex items-center justify-between gap-4 sm:block">
                  <div><p className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--color-ink-500)] sm:text-xs">{formatDate(v.date)}</p><p className="mt-0.5 text-[10px] text-[var(--color-ink-400)] sm:mt-1 sm:text-xs">Pos. {v.sitting ?? "—"} · gł. {v.votingNumber ?? "—"}</p></div>
                  <span className={`text-[11px] font-semibold sm:hidden ${outcome === "Przyjęto" ? "text-[var(--color-positive-600)]" : outcome === "Odrzucono" ? "text-[var(--color-negative-600)]" : "text-[var(--color-ink-400)]"}`}>{outcome ?? "Szczegóły →"}</span>
                </div>

                <h2 className="mt-2 text-[14px] font-semibold leading-5 text-[var(--color-ink-950)] sm:mt-0 sm:text-[15px] sm:font-medium sm:leading-6">{truncate(v.topic ?? v.title, 190)}</h2>

                <div className="mt-3 grid grid-cols-3 gap-2 border-y border-[var(--color-ink-100)] py-2 sm:mt-0 sm:flex sm:border-0 sm:py-0">
                  <VoteCount label="Za" value={v.yes} tone="positive" />
                  <VoteCount label="Przeciw" value={v.no} tone="negative" />
                  <VoteCount label="Wstrz." value={v.abstain} tone="pending" />
                </div>

                <span className={`hidden text-sm font-medium sm:block sm:text-right ${outcome === "Przyjęto" ? "text-[var(--color-positive-600)]" : outcome === "Odrzucono" ? "text-[var(--color-negative-600)]" : "text-[var(--color-ink-400)]"}`}>{outcome ?? "→"}</span>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}

function VoteCount({ label, value, tone }: { label: string; value: number | null; tone: "positive" | "negative" | "pending" }) {
  const toneClass = tone === "positive" ? "text-[var(--color-positive-600)]" : tone === "negative" ? "text-[var(--color-negative-600)]" : "text-[var(--color-pending-600)]";
  return <span className="text-center text-[10px] sm:text-left sm:text-xs"><strong className={`tabular block font-semibold sm:inline ${toneClass}`}>{value ?? "—"}</strong> <span className="text-[var(--color-ink-400)]">{label}</span></span>;
}
