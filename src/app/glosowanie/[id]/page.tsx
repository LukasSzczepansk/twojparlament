import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Avatar } from "@/components/ui/primitives";
import { VOTE_CHOICE_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { getVotingById } from "@/server/queries";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const data = await getVotingById(decodeURIComponent(id));
  return data ? { title: `${data.voting.topic ?? data.voting.title} — głosowanie` } : { title: "Głosowanie" };
}

export default async function VotingPage({ params }: Props) {
  const { id } = await params;
  const data = await getVotingById(decodeURIComponent(id));
  if (!data) notFound();
  const { voting, votes, clubs } = data;
  const outcome = voting.majorityVotes !== null && voting.yes !== null ? (voting.yes >= voting.majorityVotes ? "Przyjęto" : "Odrzucono") : null;

  return (
    <main className="container-page pb-14 pt-4 sm:pb-16 sm:pt-8">
      <Link href="/glosowania" className="inline-flex min-h-9 items-center text-[12px] font-medium text-[var(--color-ink-500)] hover:text-[var(--color-ink-900)]">← Głosowania</Link>

      <header className="mt-3 max-w-4xl sm:mt-6">
        <p className="eyebrow">{formatDate(voting.date)} · posiedzenie {voting.sitting ?? "—"} · głosowanie {voting.votingNumber ?? "—"}</p>
        <h1 className="mt-2 text-[25px] font-semibold leading-[1.2] tracking-[-0.025em] text-[var(--color-ink-950)] sm:mt-3 sm:text-[38px]">{voting.topic ?? voting.title}</h1>
        {voting.description ? <p className="mt-3 max-w-3xl text-[13px] leading-6 text-[var(--color-ink-600)] sm:mt-4 sm:text-[15px] sm:leading-7">{voting.description}</p> : null}
      </header>

      <dl className="mt-6 grid grid-cols-2 border-y border-[var(--color-ink-200)] sm:mt-8 sm:grid-cols-3 lg:grid-cols-5">
        <Result label="Za" value={voting.yes ?? 0} tone="positive" />
        <Result label="Przeciw" value={voting.no ?? 0} tone="negative" />
        <Result label="Wstrzymało się" value={voting.abstain ?? 0} tone="pending" />
        <Result label="Nie głosowało" value={voting.notParticipating ?? 0} />
        <Result label="Wynik" value={outcome ?? "—"} wide />
      </dl>

      <div className="mt-8 grid gap-9 sm:mt-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-12">
        <section>
          <div className="tp-section-head"><h2 className="tp-section-title">Kluby i koła</h2></div>

          <div className="mt-2 space-y-2 sm:hidden">
            {clubs.map((c) => (
              <div key={c.club} className="border-b border-[var(--color-ink-100)] py-3">
                <p className="text-[13px] font-semibold text-[var(--color-ink-900)]">{c.club}</p>
                <dl className="mt-2 grid grid-cols-4 gap-1 text-center text-[10px]">
                  <ClubStat label="Za" value={c.za} tone="positive" />
                  <ClubStat label="Przeciw" value={c.przeciw} tone="negative" />
                  <ClubStat label="Wstrz." value={c.wstrzymal} tone="pending" />
                  <ClubStat label="Nieob." value={c.nieobecny} />
                </dl>
              </div>
            ))}
          </div>

          <div className="mt-3 hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[500px] text-sm">
              <thead><tr className="border-b border-[var(--color-ink-100)] text-left text-[11px] uppercase tracking-[.06em] text-[var(--color-ink-400)]"><th className="py-2 font-medium">Klub</th><th className="py-2 text-right font-medium">Za</th><th className="py-2 text-right font-medium">Przeciw</th><th className="py-2 text-right font-medium">Wstrz.</th><th className="py-2 text-right font-medium">Nieob.</th></tr></thead>
              <tbody>{clubs.map((c) => <tr key={c.club} className="border-b border-[var(--color-ink-100)]"><td className="py-3 font-medium">{c.club}</td><td className="py-3 text-right tabular">{c.za}</td><td className="py-3 text-right tabular">{c.przeciw}</td><td className="py-3 text-right tabular">{c.wstrzymal}</td><td className="py-3 text-right tabular">{c.nieobecny}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section>
          <div className="tp-section-head"><h2 className="tp-section-title">Głosy imienne</h2><span className="text-[11px] text-[var(--color-ink-400)]">{votes.length} posłów</span></div>
          <div>
            {votes.map((r) => (
              <Link key={r.politicianId} href={`/polityk/${r.politicianSlug}`} className="grid grid-cols-[minmax(0,1fr)_82px] items-center gap-3 border-b border-[var(--color-ink-100)] py-3 transition-colors hover:bg-[var(--color-paper-50)] sm:grid-cols-[minmax(0,1fr)_110px]">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar src={r.photoUrl} name={r.fullName} size={34} />
                  <div className="min-w-0"><p className="truncate text-[13px] font-semibold text-[var(--color-ink-900)] sm:text-sm">{r.fullName}</p><p className="truncate text-[10px] text-[var(--color-ink-400)] sm:text-xs">{r.voteClub ?? r.partyShortName ?? "Niezrzeszony"}</p></div>
                </div>
                <span className={`text-right text-[10px] font-bold uppercase sm:text-xs ${voteTone(r.choice)}`}>{VOTE_CHOICE_LABEL[r.choice] ?? r.choice}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {voting.sourceUrl ? <div className="mt-10 border-t border-[var(--color-ink-100)] pt-5 text-xs text-[var(--color-ink-400)]">Źródło: <a href={voting.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--color-ink-600)] hover:underline">Sejm RP <ExternalLink className="h-3 w-3" /></a></div> : null}
    </main>
  );
}

function Result({ label, value, tone, wide = false }: { label: string; value: number | string; tone?: "positive" | "negative" | "pending"; wide?: boolean }) {
  const c = tone === "positive" ? "text-[var(--color-positive-600)]" : tone === "negative" ? "text-[var(--color-negative-600)]" : tone === "pending" ? "text-[var(--color-pending-600)]" : "text-[var(--color-ink-950)]";
  return <div className={`${wide ? "col-span-2 sm:col-span-1" : ""} border-r border-b border-[var(--color-ink-100)] px-3 py-3 last:border-r-0 lg:border-b-0 lg:px-4 lg:py-4`}><dt className="text-[9px] uppercase tracking-[.05em] text-[var(--color-ink-400)] sm:text-[11px]">{label}</dt><dd className={`tabular mt-1 text-[22px] font-semibold tracking-[-.03em] sm:text-[25px] ${c}`}>{typeof value === "number" ? value.toLocaleString("pl-PL") : value}</dd></div>;
}

function ClubStat({ label, value, tone }: { label: string; value: number; tone?: "positive" | "negative" | "pending" }) {
  const c = tone === "positive" ? "text-[var(--color-positive-600)]" : tone === "negative" ? "text-[var(--color-negative-600)]" : tone === "pending" ? "text-[var(--color-pending-600)]" : "text-[var(--color-ink-800)]";
  return <div><dt className="text-[var(--color-ink-400)]">{label}</dt><dd className={`tabular mt-0.5 text-[13px] font-semibold ${c}`}>{value}</dd></div>;
}

function voteTone(choice: string) {
  const value = String(choice).toLowerCase();
  if (value === "yes" || value === "za") return "text-[var(--color-positive-600)]";
  if (value === "no" || value === "przeciw") return "text-[var(--color-negative-600)]";
  if (value.includes("abst") || value.includes("wstrz")) return "text-[var(--color-pending-600)]";
  return "text-[var(--color-ink-600)]";
}
