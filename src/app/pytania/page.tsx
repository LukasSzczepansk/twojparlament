import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, EmptyState } from "@/components/ui/primitives";
import { QuestionStatusBadge } from "@/components/features/StatusBadge";
import { QUESTION_TOPICS } from "@/lib/constants";
import { formatDate, truncate } from "@/lib/utils";
import { listAllPublicQuestions } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pytania i odpowiedzi", description: "Publiczne pytania obywateli do posłów i opublikowane odpowiedzi." };

export default async function QuestionsPage({ searchParams }: { searchParams: Promise<{ temat?: string; status?: string }> }) {
  const params = await searchParams;
  const questions = await listAllPublicQuestions({ topicSlug: params.temat, status: params.status });
  const filtered = Boolean(params.temat || params.status);

  return (
    <main className="container-page pb-14 pt-3">
      <div className="hidden text-[11px] text-[var(--color-ink-500)] sm:block">
        <Link href="/" className="hover:text-[var(--color-brand-800)] hover:underline">Strona główna</Link><span className="px-1.5">›</span><span>Pytania i odpowiedzi</span>
      </div>

      <div className="tp-mobile-scroll -mx-2 mt-1 border-b border-[var(--color-ink-100)] px-2 sm:mt-5">
        <nav className="flex min-w-max">
          <Link href="/politycy" className="px-3 py-3 text-[12px] font-medium text-[var(--color-ink-500)] hover:text-[var(--color-ink-900)]">Posłowie</Link>
          <span className="border-b-2 border-[var(--color-action-700)] px-3 py-3 text-[12px] font-semibold text-[var(--color-ink-950)]">Pytania i odpowiedzi</span>
        </nav>
      </div>

      <header className="tp-page-header">
        <h1 className="tp-page-title">Pytania i odpowiedzi</h1>
        <p className="tp-page-lead">Publiczne pytania obywateli do posłów. Widać tu również status przekazania i opublikowane odpowiedzi.</p>
      </header>

      <section className="border-b border-[var(--color-ink-200)] py-3" aria-label="Filtry pytań">
        <div className="tp-mobile-scroll -mx-2 px-2">
          <div className="flex min-w-max gap-1.5">
            <FilterLink href="/pytania" active={!params.temat}>Wszystkie tematy</FilterLink>
            {QUESTION_TOPICS.slice(0, 7).map((t) => <FilterLink key={t.slug} href={`/pytania?temat=${t.slug}`} active={params.temat === t.slug}>{t.name}</FilterLink>)}
          </div>
        </div>
        <div className="tp-mobile-scroll -mx-2 mt-2 px-2">
          <div className="flex min-w-max gap-1.5">
            <FilterLink href={`/pytania${params.temat ? `?temat=${params.temat}` : ""}`} active={!params.status}>Wszystkie statusy</FilterLink>
            <FilterLink href={`/pytania?status=answered${params.temat ? `&temat=${params.temat}` : ""}`} active={params.status === "answered"}>Odpowiedziano</FilterLink>
            <FilterLink href={`/pytania?status=sent_to_politician${params.temat ? `&temat=${params.temat}` : ""}`} active={params.status === "sent_to_politician"}>Oczekujące</FilterLink>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between gap-4 py-3 text-[11px] text-[var(--color-ink-500)]">
        <p><strong className="font-semibold text-[var(--color-ink-800)]">{questions.length}</strong> publicznych pytań</p>
        <Link href="/politycy" className="shrink-0 font-semibold text-[var(--color-action-700)] hover:underline">Zadaj pytanie →</Link>
      </div>

      {questions.length === 0 ? (
        <EmptyState
          eyebrow={filtered ? "Brak wyników" : "Pierwsze pytania"}
          title={filtered ? "Nie ma pytań pasujących do tych filtrów." : "Nie ma jeszcze publicznych pytań."}
          description={filtered ? "Zmień temat lub status. Możesz też wrócić do wszystkich pytań." : "Serwis dopiero zbiera pierwsze pytania. Wybierz posła i zadaj konkretne pytanie dotyczące jego działalności publicznej."}
          action={filtered ? <Link href="/pytania" className="text-sm font-semibold text-[var(--color-action-700)] hover:underline">Pokaż wszystkie pytania →</Link> : <Link href="/politycy" className="text-sm font-semibold text-[var(--color-action-700)] hover:underline">Znajdź posła →</Link>}
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {questions.map((q) => (
            <Link key={q.id} href={`/pytanie/${q.id}`} className="block border border-[var(--color-ink-200)] bg-white transition-colors hover:border-[var(--color-ink-300)]">
              <div className="px-4 py-4 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[10px] font-medium uppercase tracking-[.045em] text-[var(--color-ink-500)]">Pytanie od {q.publicAuthorName} · {formatDate(q.submittedAt)}</p>
                  <QuestionStatusBadge status={q.status} submittedAt={q.sentAt ?? q.submittedAt} />
                </div>
                <h2 className="mt-2.5 text-[15px] font-semibold leading-[1.5] text-[var(--color-ink-950)] sm:text-[16px]">{truncate(q.content, 220)}</h2>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[var(--color-ink-100)] px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar src={q.politicianPhotoUrl} name={q.politicianFullName} size={30} />
                  <div className="min-w-0"><p className="truncate text-[12px] font-semibold text-[var(--color-ink-800)]">{q.politicianFullName}</p><p className="truncate text-[10px] text-[var(--color-ink-500)]">{q.partyShortName ?? "Poseł na Sejm RP"}</p></div>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-[var(--color-action-700)]">Szczegóły →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return <Link href={href} className={`inline-flex min-h-9 items-center rounded-[4px] border px-3 text-[11px] font-medium transition-colors ${active ? "border-[var(--color-ink-800)] bg-[var(--color-ink-900)] text-white" : "border-[var(--color-ink-200)] bg-white text-[var(--color-ink-600)] hover:border-[var(--color-ink-400)] hover:text-[var(--color-ink-900)]"}`}>{children}</Link>;
}
