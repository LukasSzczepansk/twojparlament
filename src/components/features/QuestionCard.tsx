import Link from "next/link";
import { Avatar } from "@/components/ui/primitives";
import { QuestionStatusBadge } from "@/components/features/StatusBadge";
import { formatDate, truncate } from "@/lib/utils";
import type { PublicQuestionItem } from "@/server/queries";

export function QuestionCard({ question, showTarget = true }: { question: PublicQuestionItem; showTarget?: boolean }) {
  return <Link href={`/pytanie/${question.id}`} className="block border-b border-[var(--color-ink-100)] py-4 transition-colors hover:bg-white">
    {showTarget ? <div className="mb-3 flex items-center gap-2"><Avatar src={question.politicianPhotoUrl} name={question.politicianFullName} size={28} /><span className="text-[13px] font-medium text-[var(--color-ink-800)]">{question.politicianFullName}</span>{question.partyShortName ? <span className="text-xs text-[var(--color-ink-400)]">· {question.partyShortName}</span> : null}</div> : null}
    <p className="text-[15px] font-medium leading-6 text-[var(--color-ink-900)]">{truncate(question.content, 180)}</p>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-[var(--color-ink-400)]">{question.publicAuthorName} · {formatDate(question.submittedAt)}</span><QuestionStatusBadge status={question.status} submittedAt={question.sentAt ?? question.submittedAt} /></div>
  </Link>;
}

export function QuestionAnswerPreview({ question, showTarget = true }: { question: PublicQuestionItem; showTarget?: boolean }) {
  return <article className="border-b border-[var(--color-ink-100)] py-5 first:pt-0 last:border-0 last:pb-0">
    {showTarget ? <div className="mb-3 flex items-center gap-2"><Avatar src={question.politicianPhotoUrl} name={question.politicianFullName} size={30} /><span className="text-sm font-medium text-[var(--color-ink-900)]">{question.politicianFullName}</span>{question.partyShortName ? <span className="text-xs text-[var(--color-ink-400)]">· {question.partyShortName}</span> : null}</div> : null}
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><h3 className="text-[16px] font-medium leading-6 text-[var(--color-ink-950)]">{question.content}</h3><p className="mt-2 text-xs text-[var(--color-ink-400)]">{question.publicAuthorName} · {formatDate(question.submittedAt)}</p></div><QuestionStatusBadge status={question.status} submittedAt={question.sentAt ?? question.submittedAt} /></div>
    {question.answerContent ? <div className="mt-4 border-l-2 border-[var(--color-ink-200)] pl-4"><p className="eyebrow">Odpowiedź</p><p className="mt-2 text-sm leading-6 text-[var(--color-ink-700)]">{truncate(question.answerContent, 240)}</p></div> : null}
    <Link href={`/pytanie/${question.id}`} className="mt-4 inline-flex text-sm font-medium text-[var(--color-action-700)] hover:underline">Zobacz pytanie →</Link>
  </article>;
}
