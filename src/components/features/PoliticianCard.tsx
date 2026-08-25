import Link from "next/link";
import { Avatar } from "@/components/ui/primitives";
import { getClubColor } from "@/lib/partyIdentity";
import type { PoliticianListItem } from "@/server/queries";

export function PoliticianCard({ politician }: { politician: PoliticianListItem }) {
  const club = politician.partyShortName ?? "Niezrzeszony";
  const clubColor = getClubColor(politician.partyShortName, politician.partyColor);
  const role = politician.roleTitle ?? "Poseł na Sejm RP";
  const district = politician.districtNumber
    ? `Okręg ${politician.districtNumber}${politician.districtName ? ` — ${politician.districtName}` : ""}`
    : politician.voivodeship ?? "Sejm RP";

  return (
    <article className="border border-[var(--color-ink-200)] bg-white transition-colors hover:border-[var(--color-ink-300)]">
      <div className="flex items-center gap-3 p-3 sm:min-h-[96px] sm:px-3.5 sm:py-3">
        <Avatar src={politician.photoUrl} name={politician.fullName} size={58} className="!h-[54px] !w-[54px] shrink-0 sm:!h-[58px] sm:!w-[58px]" />
        <div className="min-w-0 flex-1">
          <Link href={`/polityk/${politician.slug}`} className="block truncate text-[15px] font-semibold leading-5 text-[var(--color-ink-950)] hover:text-[var(--color-brand-800)] hover:underline sm:text-[14px]">
            {politician.fullName}
          </Link>
          <div className="mt-1 flex min-w-0 items-center gap-2 text-[12px] text-[var(--color-ink-700)]">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: clubColor }} aria-hidden />
            <span className="truncate">{club}</span>
          </div>
          <p className="mt-1 truncate text-[11px] text-[var(--color-ink-500)] sm:hidden">{district}</p>
        </div>
        <Link href={`/polityk/${politician.slug}`} className="flex h-10 w-8 shrink-0 items-center justify-end text-lg text-[var(--color-ink-300)] sm:hidden" aria-label={`Profil: ${politician.fullName}`}>›</Link>
      </div>

      <div className="hidden min-h-[54px] flex-col justify-center border-t border-[var(--color-ink-100)] bg-[var(--color-paper-50)] px-3.5 py-2 text-center sm:flex">
        <p className="text-[11px] font-medium leading-4 text-[var(--color-ink-700)]">{role}</p>
        <p className="text-[10px] leading-4 text-[var(--color-ink-500)]">{district}</p>
      </div>

      <div className="grid grid-cols-2 border-t border-[var(--color-ink-100)]">
        <Link href={`/polityk/${politician.slug}`} className="flex min-h-10 items-center justify-center border-r border-[var(--color-ink-100)] text-[12px] font-medium text-[var(--color-ink-600)] transition-colors hover:bg-[var(--color-paper-50)] hover:text-[var(--color-brand-800)]">
          Profil
        </Link>
        <Link href={`/polityk/${politician.slug}/zapytaj`} className="flex min-h-10 items-center justify-center text-[12px] font-semibold text-[var(--color-action-700)] transition-colors hover:bg-[var(--color-action-50)]">
          Zadaj pytanie
        </Link>
      </div>
    </article>
  );
}

export function PoliticianListRow({ politician }: { politician: PoliticianListItem }) {
  return <PoliticianCard politician={politician} />;
}
