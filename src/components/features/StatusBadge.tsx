import { daysAgo } from "@/lib/utils";

export function QuestionStatusBadge({ status, submittedAt }: { status: string; submittedAt?: Date | string }) {
  let label = "W moderacji";
  let tone = "text-[var(--color-ink-500)]";
  let border = "border-[var(--color-ink-200)]";
  if (status === "answered") { label = "Odpowiedziano"; tone = "text-[var(--color-positive-600)]"; border = "border-[var(--color-positive-100)]"; }
  else if (status === "sent_to_politician") { const days = submittedAt ? daysAgo(submittedAt) : 0; label = days >= 14 ? `Bez odpowiedzi od ${days} dni` : "Oczekuje na odpowiedź"; tone = days >= 14 ? "text-[var(--color-ink-500)]" : "text-[var(--color-pending-600)]"; border = days >= 14 ? "border-[var(--color-ink-200)]" : "border-[var(--color-pending-100)]"; }
  else if (status === "approved") { label = "Zaakceptowane — do wysłania"; tone = "text-[var(--color-brand-700)]"; border = "border-[var(--color-brand-100)]"; }
  else if (status === "rejected") { label = "Odrzucone"; }
  return <span className={`inline-flex whitespace-nowrap border-b pb-0.5 text-[11px] font-semibold ${tone} ${border}`}>{label}</span>;
}
