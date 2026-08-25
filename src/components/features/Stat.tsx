import { cn } from "@/lib/utils";

export function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1 border-[var(--color-ink-100)] px-4 py-3 first:pl-0", className)}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-400)]">{label}</p>
      <p className="text-2xl font-bold text-[var(--color-ink-950)]">{value}</p>
    </div>
  );
}

export function StatRow({ stats }: { stats: { label: string; value: string }[] }) {
  return (
    <div className="grid grid-cols-2 divide-x divide-[var(--color-ink-100)] rounded-xl border border-[var(--color-ink-100)] bg-white sm:grid-cols-4 sm:divide-x">
      {stats.map((s) => (
        <div key={s.label} className="px-4 py-4 first:pl-5 sm:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-400)]">{s.label}</p>
          <p className="mt-1 text-2xl font-bold text-[var(--color-ink-950)]">{s.value}</p>
        </div>
      ))}
    </div>
  );
}
