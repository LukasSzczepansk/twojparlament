import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/primitives";
import { formatDate, truncate } from "@/lib/utils";
import { listRecentActivityFeed } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Aktywność", description: "Chronologiczny zapis aktywności parlamentarnej i publicznych pytań." };

export default async function ActivityPage() {
  const activity = await listRecentActivityFeed(50);
  return <main className="container-page py-10 sm:py-12"><header className="max-w-3xl"><p className="eyebrow">Dziennik zmian</p><h1 className="mt-3 text-[40px] font-medium tracking-[-.035em] text-[var(--color-ink-950)] sm:text-[48px]">Aktywność</h1><p className="mt-3 text-[16px] leading-7 text-[var(--color-ink-600)]">Głosowania, interpelacje oraz publiczne pytania i odpowiedzi w kolejności chronologicznej.</p></header><div className="mt-8 max-w-4xl border-t border-[var(--color-ink-200)]">{activity.length === 0 ? <EmptyState title="Brak zarejestrowanej aktywności" /> : activity.map((item, i) => <ActivityRow key={i} item={item} />)}</div></main>;
}

function ActivityRow({ item }: { item: Awaited<ReturnType<typeof listRecentActivityFeed>>[number] }) {
  if (item.type === "voting") return <Link href={`/glosowanie/${encodeURIComponent(item.votingId)}`} className="grid gap-2 border-b border-[var(--color-ink-100)] py-4 sm:grid-cols-[120px_1fr]"><span className="text-xs text-[var(--color-ink-400)]">{formatDate(item.at)}</span><div><span className="eyebrow">Głosowanie</span><p className="mt-1 text-sm text-[var(--color-ink-800)]">{truncate(item.title, 160)}</p></div></Link>;
  if (item.type === "interpellation") return <Link href={`/polityk/${item.politicianSlug}?tab=aktywnosc`} className="grid gap-2 border-b border-[var(--color-ink-100)] py-4 sm:grid-cols-[120px_1fr]"><span className="text-xs text-[var(--color-ink-400)]">{formatDate(item.at)}</span><div><span className="eyebrow">Interpelacja · {item.politicianFullName}</span><p className="mt-1 text-sm text-[var(--color-ink-800)]">{truncate(item.title, 160)}</p></div></Link>;
  return <Link href={`/pytanie/${item.questionId}`} className="grid gap-2 border-b border-[var(--color-ink-100)] py-4 sm:grid-cols-[120px_1fr]"><span className="text-xs text-[var(--color-ink-400)]">{formatDate(item.at)}</span><div><span className="eyebrow">{item.type === "answered" ? "Odpowiedź" : "Pytanie"} · {item.politicianFullName}</span><p className="mt-1 text-sm text-[var(--color-ink-800)]">{truncate(item.content, 160)}</p></div></Link>;
}
