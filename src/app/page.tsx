import Link from "next/link";
import { Avatar } from "@/components/ui/primitives";
import { HeroSearch } from "@/components/features/SearchBox";
import { QuestionStatusBadge } from "@/components/features/StatusBadge";
import { formatDate, formatPct, truncate } from "@/lib/utils";
import {
  getParliamentOverview,
  listRecentAnsweredQuestions,
  listRecentPendingQuestions,
  listRecentVotings,
} from "@/server/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [overview, answers, pending, votings] = await Promise.all([
    getParliamentOverview(),
    listRecentAnsweredQuestions(3),
    listRecentPendingQuestions(3),
    listRecentVotings(4),
  ]);

  const questions = [
    ...answers.map((q) => ({ ...q, answered: true })),
    ...pending.map((q) => ({ ...q, answered: false })),
  ]
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, 4);

  return (
    <main className="bg-white">
      <section className="container-page py-8 sm:py-10 lg:py-12">
        <div className="grid gap-9 lg:grid-cols-[1.12fr_.88fr] lg:gap-0">
          <div className="lg:pr-12 xl:pr-16">
            <p className="section-kicker text-[var(--color-action-700)]">TwójParlament · Sejm RP</p>
            <h1 className="mt-3 max-w-[670px] text-balance text-[36px] font-semibold leading-[1.03] tracking-[-0.04em] text-[var(--color-ink-950)] sm:text-[46px] lg:text-[50px]">
              Znajdź swojego posła.
            </h1>
            <p className="mt-4 max-w-[640px] text-[14px] leading-6 text-[var(--color-ink-600)] sm:text-[15px]">
              Sprawdzaj, jak głosuje i czym się zajmuje. Zadawaj publiczne pytania bez zakładania konta.
            </p>

            <div className="mt-6 max-w-[640px]">
              <HeroSearch />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10.5px] leading-5 text-[var(--color-ink-500)] sm:text-[11px]">
              <span>Dane parlamentarne: API Sejmu RP</span>
              <Link href="/o-projekcie" className="font-semibold text-[var(--color-action-700)] hover:underline">
                Jak działa serwis →
              </Link>
            </div>
          </div>

          <aside className="border-t border-[var(--color-ink-200)] pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0 xl:pl-12">
            <p className="section-kicker">Sejm · X kadencja</p>
            <dl className="mt-3 border-t border-[var(--color-ink-200)]">
              <ParliamentFact
                label="Aktualnych posłów"
                value={overview.activePoliticians.toLocaleString("pl-PL")}
                detail="aktywnych profili w bazie"
                href="/politycy"
              />
              <ParliamentFact label="Kadencja Sejmu" value="X" detail="bieżąca kadencja" href="/sejm" />
              <ParliamentFact
                label="Średnia frekwencja"
                value={overview.averageAttendance !== null ? formatPct(overview.averageAttendance) : "—"}
                detail="na podstawie danych Sejmu"
                href="/sejm"
              />
              <ParliamentFact
                label="Ostatnie głosowanie"
                value={overview.latestVoting?.votingNumber ? `nr ${overview.latestVoting.votingNumber}` : "—"}
                detail="najnowsze zsynchronizowane dane"
                href="/glosowania"
                last
              />
            </dl>
            <Link href="/sejm" className="mt-4 inline-flex text-[11px] font-semibold text-[var(--color-action-700)] hover:underline">
              Zobacz dane o Sejmie →
            </Link>
          </aside>
        </div>
      </section>

      <section className="border-t border-[var(--color-ink-100)]">
        <div className="container-page grid lg:grid-cols-2">
          <div className="py-8 lg:border-r lg:border-[var(--color-ink-200)] lg:pr-10 xl:pr-12">
            <SectionHeading title="Pytania i odpowiedzi" href="/pytania" linkLabel="Wszystkie pytania" />

            {questions.length ? (
              <div className="mt-4 border border-[var(--color-ink-200)] bg-white">
                {questions.map((q, index) => (
                  <QuestionRow key={q.id} question={q} answered={q.answered} last={index === questions.length - 1} />
                ))}
              </div>
            ) : (
              <div className="mt-4 flex min-h-[300px] flex-col items-center justify-center border border-[var(--color-ink-200)] bg-[var(--color-paper-50)] px-6 py-10 text-center sm:min-h-[330px]">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--color-ink-200)] bg-white text-[24px] font-medium text-[var(--color-ink-500)]" aria-hidden="true">
                  ?
                </div>
                <h2 className="mt-5 text-[23px] font-semibold tracking-[-0.025em] text-[var(--color-ink-950)]">Zaczynamy.</h2>
                <p className="mt-2 max-w-[430px] text-[12.5px] leading-5 text-[var(--color-ink-600)] sm:text-[13px]">
                  Nie ma jeszcze publicznych pytań. Możesz zadać pierwsze pytanie wybranemu posłowi — konto nie jest wymagane.
                </p>
                <Link
                  href="/politycy"
                  className="mt-5 inline-flex h-10 items-center justify-center rounded-[5px] bg-[var(--color-action-700)] px-5 text-[12px] font-semibold text-white transition-colors hover:bg-[var(--color-action-800)]"
                >
                  Zadaj pierwsze pytanie
                </Link>
                <p className="mt-6 border-t border-[var(--color-ink-200)] pt-4 text-[10px] leading-4 text-[var(--color-ink-500)]">
                  Pytania są publikowane po weryfikacji i moderacji. Nic nie jest wysyłane do posła bez kontroli serwisu.
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-[var(--color-ink-200)] py-8 lg:border-t-0 lg:pl-10 xl:pl-12">
            <SectionHeading title="Ostatnie głosowania" href="/glosowania" linkLabel="Wszystkie głosowania" />

            <div className="mt-4 border border-[var(--color-ink-200)] bg-white">
              {votings.length ? (
                votings.map((v, index) => (
                  <Link
                    href={`/glosowanie/${encodeURIComponent(v.id)}`}
                    key={v.id}
                    className={`group grid gap-3 px-4 py-4 transition-colors hover:bg-[var(--color-paper-50)] sm:grid-cols-[72px_minmax(0,1fr)_92px_14px] sm:items-center sm:gap-4 ${
                      index === votings.length - 1 ? "" : "border-b border-[var(--color-ink-100)]"
                    }`}
                  >
                    <div>
                      <p className="text-[9.5px] font-semibold uppercase leading-4 tracking-[.02em] text-[var(--color-ink-600)]">{formatDate(v.date)}</p>
                      <p className="mt-0.5 text-[9px] text-[var(--color-ink-400)]">głos. {v.votingNumber ?? "—"}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-semibold leading-[1.45] text-[var(--color-ink-900)] sm:text-[12px]">
                        {truncate(v.topic ?? v.title, 105)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-[9.5px] tabular sm:block sm:text-right">
                      <span className="font-semibold text-[var(--color-positive-600)]">{v.yes ?? "—"} za</span>
                      <span className="text-[var(--color-negative-600)] sm:ml-2">{v.no ?? "—"} przeciw</span>
                      <span className="text-[var(--color-ink-500)] sm:mt-0.5 sm:block">{v.abstain ?? "—"} wstrz.</span>
                    </div>
                    <span className="hidden text-[13px] text-[var(--color-ink-400)] transition-transform group-hover:translate-x-0.5 sm:block">→</span>
                  </Link>
                ))
              ) : (
                <div className="px-4 py-8 text-center text-[12px] text-[var(--color-ink-500)]">Brak zsynchronizowanych głosowań.</div>
              )}
              <Link
                href="/glosowania"
                className="flex min-h-10 items-center justify-center border-t border-[var(--color-ink-100)] px-4 text-[10.5px] font-semibold text-[var(--color-action-700)] hover:bg-[var(--color-paper-50)]"
              >
                Zobacz więcej głosowań →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--color-ink-100)]">
        <div className="container-page grid py-6 sm:grid-cols-2 lg:grid-cols-4">
          <QuickLink href="/politycy" title="Posłowie" description="Wyszukaj posła i sprawdź jego aktywność." />
          <QuickLink href="/partie" title="Partie i kluby" description="Zobacz skład klubów i kół parlamentarnych." />
          <QuickLink href="/sejm" title="O Sejmie" description="Kadencja, dane i informacje o parlamencie." />
          <QuickLink href="/o-projekcie" title="Źródła danych" description="Sprawdź, skąd pochodzą prezentowane informacje." last />
        </div>
      </section>
    </main>
  );
}

function ParliamentFact({
  label,
  value,
  detail,
  href,
  last = false,
}: {
  label: string;
  value: string;
  detail: string;
  href: string;
  last?: boolean;
}) {
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_auto_14px] items-center gap-4 py-3.5 ${last ? "" : "border-b border-[var(--color-ink-100)]"}`}>
      <div className="min-w-0">
        <dt className="text-[11px] font-medium text-[var(--color-ink-800)]">{label}</dt>
        <p className="mt-0.5 text-[9.5px] leading-4 text-[var(--color-ink-500)]">{detail}</p>
      </div>
      <dd className="text-[19px] font-semibold tabular tracking-[-0.02em] text-[var(--color-ink-950)]">{value}</dd>
      <Link href={href} aria-label={`Zobacz: ${label}`} className="text-[13px] text-[var(--color-ink-400)] hover:text-[var(--color-action-700)]">→</Link>
    </div>
  );
}

function SectionHeading({ title, href, linkLabel }: { title: string; href: string; linkLabel: string }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-[var(--color-ink-200)] pb-2.5">
      <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--color-ink-950)] sm:text-[20px]">{title}</h2>
      <Link href={href} className="shrink-0 text-[10.5px] font-semibold text-[var(--color-action-700)] hover:underline">
        {linkLabel} →
      </Link>
    </div>
  );
}

type Question = Awaited<ReturnType<typeof listRecentAnsweredQuestions>>[number];
function QuestionRow({ question: q, answered, last = false }: { question: Question; answered: boolean; last?: boolean }) {
  return (
    <Link
      href={`/pytanie/${q.id}`}
      className={`group block px-4 py-4 transition-colors hover:bg-[var(--color-paper-50)] ${last ? "" : "border-b border-[var(--color-ink-100)]"}`}
    >
      <div className="flex items-start gap-3">
        <Avatar src={q.politicianPhotoUrl} name={q.politicianFullName} size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-[var(--color-ink-900)]">{q.politicianFullName}</p>
              <p className="mt-0.5 text-[9.5px] text-[var(--color-ink-500)]">{q.partyShortName ?? "Poseł na Sejm RP"} · {formatDate(q.submittedAt)}</p>
            </div>
            {answered ? (
              <span className="text-[9.5px] font-semibold text-[var(--color-positive-600)]">Odpowiedziano</span>
            ) : (
              <QuestionStatusBadge status={q.status} submittedAt={q.sentAt ?? q.submittedAt} />
            )}
          </div>
          <p className="mt-2 text-[11.5px] font-medium leading-[1.5] text-[var(--color-ink-900)] sm:text-[12px]">{truncate(q.content, 130)}</p>
        </div>
        <span className="mt-1 text-[12px] text-[var(--color-ink-400)] transition-transform group-hover:translate-x-0.5">→</span>
      </div>
    </Link>
  );
}

function QuickLink({ href, title, description, last = false }: { href: string; title: string; description: string; last?: boolean }) {
  return (
    <Link
      href={href}
      className={`group py-4 sm:px-5 lg:py-2 lg:px-6 ${last ? "" : "border-b border-[var(--color-ink-100)] sm:border-b-0 sm:border-r sm:border-[var(--color-ink-200)]"} sm:first:pl-0 lg:last:pr-0`}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[11.5px] font-semibold text-[var(--color-ink-900)]">{title}</h3>
        <span className="text-[12px] text-[var(--color-action-700)] transition-transform group-hover:translate-x-0.5">→</span>
      </div>
      <p className="mt-1 text-[9.5px] leading-4 text-[var(--color-ink-500)]">{description}</p>
    </Link>
  );
}
