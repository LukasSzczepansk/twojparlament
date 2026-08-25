import Link from "next/link";
import { Avatar } from "@/components/ui/primitives";
import { ClubBadge } from "@/components/features/ClubBadge";
import type { RankingRowItem } from "@/server/queries";

export function RankingTable({ rows }: { rows: RankingRowItem[] }) {
  return (
    <div className="border-y border-[var(--color-ink-200)] bg-white">
      <div className="sm:hidden">
        {rows.map((row, i) => (
          <Link key={row.id} href={`/polityk/${row.slug}`} className="block border-b border-[var(--color-ink-100)] py-3.5 last:border-b-0">
            <div className="flex items-center gap-3">
              <span className="w-5 shrink-0 text-[11px] font-semibold text-[var(--color-ink-400)]">{i + 1}</span>
              <Avatar src={row.photoUrl} name={row.fullName} size={38} />
              <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-[var(--color-ink-900)]">{row.fullName}</p><p className="mt-0.5 truncate text-[10px] text-[var(--color-ink-500)]">{row.partyShortName ?? "Niezrzeszony"}{row.districtName ? ` · ${row.districtName}` : ""}</p></div>
              <div className="text-right"><p className="tabular text-[16px] font-semibold text-[var(--color-ink-950)]">{row.pct}%</p><p className="text-[9px] text-[var(--color-ink-400)]">{row.answered}/{row.total} odp.</p></div>
            </div>
          </Link>
        ))}
      </div>

      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[620px] border-collapse text-sm">
          <thead><tr className="border-b border-[var(--color-ink-100)] text-left text-[10px] font-semibold uppercase tracking-[.05em] text-[var(--color-ink-400)]"><th className="px-3 py-3">#</th><th className="px-3 py-3">Polityk</th><th className="px-3 py-3">Pytania</th><th className="px-3 py-3">Odpowiedzi</th><th className="px-3 py-3">Odsetek</th><th className="px-3 py-3">Śr. czas</th></tr></thead>
          <tbody>{rows.map((row, i) => <tr key={row.id} className="border-b border-[var(--color-ink-100)] last:border-0 hover:bg-[var(--color-paper-50)]"><td className="px-3 py-3 text-[var(--color-ink-500)]">{i + 1}</td><td className="px-3 py-3"><Link href={`/polityk/${row.slug}`} className="flex items-center gap-2.5"><Avatar src={row.photoUrl} name={row.fullName} size={32} /><span><span className="block font-medium text-[var(--color-ink-900)]">{row.fullName}</span><span className="mt-1 flex flex-wrap items-center gap-1.5">{row.partyShortName ? <ClubBadge shortName={row.partyShortName} color={row.partyColor} compact /> : <span className="text-xs text-[var(--color-ink-500)]">Niezrzeszony</span>}{row.districtName ? <span className="text-xs text-[var(--color-ink-500)]">• {row.districtName}</span> : null}</span></span></Link></td><td className="px-3 py-3 text-[var(--color-ink-700)]">{row.total}</td><td className="px-3 py-3 text-[var(--color-ink-700)]">{row.answered}</td><td className="px-3 py-3 font-semibold text-[var(--color-ink-900)]">{row.pct}%</td><td className="px-3 py-3 text-[var(--color-ink-700)]">{row.avgResponseDays !== null ? `${row.avgResponseDays} dni` : "—"}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

export function MiniRankingList({ rows }: { rows: RankingRowItem[] }) {
  return (
    <ol className="flex flex-col divide-y divide-[var(--color-ink-100)]">
      {rows.map((row, i) => (
        <li key={row.id}>
          <Link href={`/polityk/${row.slug}`} className="flex min-h-14 items-center gap-3 py-3 hover:bg-[var(--color-paper-50)]">
            <span className="w-5 text-sm font-semibold text-[var(--color-ink-400)]">{i + 1}</span>
            <Avatar src={row.photoUrl} name={row.fullName} size={32} />
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-[var(--color-ink-900)]">{row.fullName}</span>{row.partyShortName ? <ClubBadge shortName={row.partyShortName} color={row.partyColor} compact className="mt-1 max-w-[120px]" /> : <span className="block truncate text-xs text-[var(--color-ink-500)]">Niezrzeszony</span>}</span>
            <span className="text-sm font-bold text-[var(--color-ink-950)]">{row.pct}%</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
