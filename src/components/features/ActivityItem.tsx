import Link from "next/link";
import { timeAgo, truncate } from "@/lib/utils";

export type FeedItem =
  | { type: "answered"; at: Date; politicianFullName: string; politicianSlug: string; questionId: string; content: string }
  | { type: "asked"; at: Date; politicianFullName: string; politicianSlug: string; questionId: string; content: string }
  | { type: "voting"; at: Date; votingId: string; title: string; yes: number | null; no: number | null; abstain: number | null }
  | { type: "interpellation"; at: Date; politicianFullName: string; politicianSlug: string; interpellationId: string; title: string };

export function ActivityItem({ item }: { item: FeedItem }) {
  const label = item.type === "answered" ? "Odpowiedź" : item.type === "asked" ? "Pytanie" : item.type === "interpellation" ? "Interpelacja" : "Głosowanie";
  const tone = item.type === "answered" ? "text-[var(--color-positive-600)]" : item.type === "asked" ? "text-[var(--color-pending-600)]" : item.type === "interpellation" ? "text-[var(--color-action-700)]" : "text-[var(--color-brand-700)]";

  const content = item.type === "answered" ? (
    <><span className="font-semibold text-[var(--color-ink-900)]">{item.politicianFullName}</span> odpowiedział(a) na pytanie „{truncate(item.content, 80)}”</>
  ) : item.type === "asked" ? (
    <>Opublikowano nowe pytanie do <span className="font-semibold text-[var(--color-ink-900)]">{item.politicianFullName}</span></>
  ) : item.type === "interpellation" ? (
    <><span className="font-semibold text-[var(--color-ink-900)]">{item.politicianFullName}</span> złożył(a) interpelację „{truncate(item.title, 72)}”</>
  ) : (
    <>Sejm przeprowadził głosowanie „<span className="font-medium text-[var(--color-ink-900)]">{truncate(item.title, 68)}</span>”{item.yes !== null ? ` — ZA ${item.yes}, PRZECIW ${item.no ?? 0}, WSTRZ. ${item.abstain ?? 0}` : ""}</>
  );

  const href = item.type === "voting" ? `/glosowanie/${encodeURIComponent(item.votingId)}`
    : item.type === "interpellation" ? `/polityk/${item.politicianSlug}?tab=interpelacje`
    : `/pytanie/${item.questionId}`;

  return (
    <Link href={href} className="grid grid-cols-[78px_minmax(0,1fr)] gap-3 border-b border-[var(--color-ink-100)] py-3.5 transition-colors hover:bg-[var(--color-paper-50)] sm:grid-cols-[94px_minmax(0,1fr)]">
      <div><p className={`text-[10px] font-semibold uppercase tracking-[.045em] ${tone}`}>{label}</p><p className="mt-1 text-[10px] text-[var(--color-ink-400)]">{timeAgo(item.at)}</p></div>
      <p className="text-[12px] leading-5 text-[var(--color-ink-700)] sm:text-sm">{content}</p>
    </Link>
  );
}
