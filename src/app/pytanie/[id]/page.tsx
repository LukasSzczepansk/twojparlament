import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/ui/primitives";
import { ShareButtons } from "@/components/features/ShareButtons";
import { QuestionStatusBadge } from "@/components/features/StatusBadge";
import { formatDate, truncate } from "@/lib/utils";
import { getPublicQuestionById } from "@/server/queries";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const q = await getPublicQuestionById(id);
  return q ? { title: `Pytanie do ${q.politicianFullName}`, description: truncate(q.content, 160) } : { title: "Nie znaleziono pytania" };
}

export default async function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = await getPublicQuestionById(id);
  if (!q) notFound();

  return (
    <main className="container-page pb-14 pt-4 sm:pb-16 sm:pt-8">
      <Link href={`/polityk/${q.politicianSlug}?tab=pytania`} className="inline-flex min-h-9 items-center text-[12px] font-medium text-[var(--color-ink-500)] hover:text-[var(--color-ink-900)]">← Pytania do posła</Link>

      <div className="mt-3 grid gap-7 lg:grid-cols-[minmax(0,1fr)_290px] lg:gap-14">
        <article className="min-w-0 max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-ink-200)] pb-3">
            <p className="eyebrow">Publiczne pytanie</p>
            <QuestionStatusBadge status={q.status} submittedAt={q.sentAt ?? q.submittedAt} />
          </div>

          <h1 className="mt-5 text-[24px] font-semibold leading-[1.28] tracking-[-0.022em] text-[var(--color-ink-950)] sm:mt-7 sm:text-[36px]">{q.content}</h1>
          <p className="mt-4 text-[12px] leading-5 text-[var(--color-ink-500)] sm:text-sm">{q.publicAuthorName}{q.authorCity ? ` · ${q.authorCity}` : ""} · {formatDate(q.submittedAt)}</p>

          <section className="mt-8 border-t border-[var(--color-ink-200)] pt-5 sm:mt-10 sm:pt-7">
            <p className="eyebrow">Odpowiedź posła</p>
            {q.answerContent ? (
              <>
                <div className="mt-4 whitespace-pre-line text-[15px] leading-7 text-[var(--color-ink-800)] sm:text-[16px]">{q.answerContent}</div>
                <div className="mt-6 flex items-center gap-3 border-t border-[var(--color-ink-100)] pt-4">
                  <Avatar src={q.politicianPhotoUrl} name={q.politicianFullName} size={38} />
                  <div><p className="text-[13px] font-semibold text-[var(--color-ink-900)]">{q.politicianFullName}</p><p className="mt-0.5 text-[10px] text-[var(--color-ink-400)]">{q.answerPublishedAt ? `Odpowiedź opublikowana ${formatDate(q.answerPublishedAt)}` : "Odpowiedź opublikowana"}</p></div>
                </div>
              </>
            ) : (
              <div className="tp-empty mt-4">
                <p className="text-[14px] font-semibold text-[var(--color-ink-900)]">Odpowiedź nie została jeszcze opublikowana.</p>
                <p className="mt-1.5 text-[12px] leading-5 text-[var(--color-ink-600)]">Status pytania widoczny powyżej pokazuje, na jakim etapie znajduje się jego obsługa.</p>
              </div>
            )}
          </section>

          <div className="mt-8 border-t border-[var(--color-ink-100)] pt-5 sm:mt-10"><ShareButtons url={`https://twojparlament.pl/pytanie/${id}`} title={`Pytanie do ${q.politicianFullName}: ${truncate(q.content, 120)}`} /></div>
        </article>

        <aside className="h-fit border-t border-[var(--color-ink-200)] pt-4 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-1">
          <p className="eyebrow">Pytanie skierowane do</p>
          <Link href={`/polityk/${q.politicianSlug}`} className="mt-3 flex min-h-14 items-center gap-3 rounded-[5px] transition-colors hover:bg-[var(--color-paper-50)] lg:-mx-2 lg:px-2">
            <Avatar src={q.politicianPhotoUrl} name={q.politicianFullName} size={48} />
            <div className="min-w-0"><p className="truncate font-semibold text-[var(--color-ink-950)]">{q.politicianFullName}</p><p className="mt-0.5 truncate text-xs text-[var(--color-ink-500)]">{q.partyShortName ?? "Poseł na Sejm RP"}</p></div>
          </Link>
          {q.topicName ? <div className="mt-5 border-t border-[var(--color-ink-100)] pt-4"><p className="eyebrow">Temat</p><p className="mt-2 text-sm text-[var(--color-ink-700)]">{q.topicName}</p></div> : null}
          <div className="mt-5 border-t border-[var(--color-ink-100)] pt-4"><Link href={`/polityk/${q.politicianSlug}/zapytaj`} className="text-[12px] font-semibold text-[var(--color-action-700)] hover:underline">Zadaj własne pytanie →</Link></div>
        </aside>
      </div>
    </main>
  );
}
