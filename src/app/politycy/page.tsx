import type { Metadata } from "next";
import Link from "next/link";
import { PoliticianCard } from "@/components/features/PoliticianCard";
import { FilterBar } from "@/components/features/FilterBar";
import { EmptyState } from "@/components/ui/primitives";
import { listCommitteeOptions, listDistrictsAll, listPoliticians, listPartiesAll, listVoivodeships } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Posłowie", description: "Znajdź posła na Sejm RP, zobacz jego profil i zadaj publiczne pytanie." };

export default async function PoliticiansPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const [parties, voivodeships, committees, districts] = await Promise.all([
    listPartiesAll(),
    listVoivodeships(),
    listCommitteeOptions(),
    listDistrictsAll(),
  ]);

  const politicians = await listPoliticians({
    q: params.q,
    partySlug: params.partia,
    voivodeship: params.woj,
    districtId: params.okreg,
    hasAnswered: params.aktywnosc === "odpowiedzial",
    hasPending: params.aktywnosc === "oczekuje",
    verifiedOnly: params.aktywnosc === "zweryfikowany",
    committeeCode: params.komisja,
    sort: (params.sort as "name" | "attendance" | "interpellations" | undefined) ?? "name",
  });

  const hasFilters = Boolean(params.q || params.partia || params.woj || params.okreg || params.aktywnosc || params.komisja);

  return (
    <main className="container-page pb-12 pt-3 sm:pb-16">
      <div className="hidden text-[11px] text-[var(--color-ink-500)] sm:block">
        <Link href="/" className="hover:text-[var(--color-brand-800)] hover:underline">Strona główna</Link>
        <span className="px-1.5">›</span>
        <span>Posłowie</span>
      </div>

      <div className="tp-mobile-scroll -mx-2 mt-1 border-b border-[var(--color-ink-100)] px-2 sm:mt-5">
        <nav className="flex min-w-max" aria-label="Widoki">
          <span className="border-b-2 border-[var(--color-action-700)] px-3 py-3 text-[12px] font-semibold text-[var(--color-ink-950)]">Posłowie</span>
          <Link href="/pytania" className="px-3 py-3 text-[12px] font-medium text-[var(--color-ink-500)] hover:text-[var(--color-ink-900)]">Pytania i odpowiedzi</Link>
        </nav>
      </div>

      <header className="tp-page-header">
        <h1 className="tp-page-title">Znajdź posła</h1>
        <p className="tp-page-lead">Wyszukaj po nazwisku, miejscowości, klubie lub okręgu. Z profilu przejdziesz do głosowań, danych i publicznych pytań.</p>
      </header>

      <FilterBar
        parties={parties.map((p) => ({ value: p.slug, label: p.name }))}
        voivodeships={voivodeships.map((v) => ({ value: v, label: v }))}
        committees={committees}
        districts={districts.filter((d) => d.number !== null).map((d) => ({ value: d.id, label: `${d.number}. ${d.name}` }))}
      />

      <div className="flex items-center justify-between py-3 text-[11px] text-[var(--color-ink-500)]">
        <p><strong className="font-semibold text-[var(--color-ink-800)]">{politicians.length}</strong> {politicians.length === 1 ? "wynik" : "wyników"}</p>
        <p className="hidden sm:block">Sejm RP · X kadencja</p>
      </div>

      {politicians.length === 0 ? (
        <EmptyState
          eyebrow={hasFilters ? "Brak wyników" : "Posłowie"}
          title={hasFilters ? "Nie znaleźliśmy posła dla tych kryteriów." : "Lista posłów jest chwilowo niedostępna."}
          description={hasFilters ? "Spróbuj nazwiska bez polskich znaków, wybierz inny okręg albo wyczyść filtry." : "Dane są pobierane z oficjalnych źródeł Sejmu RP."}
          action={hasFilters ? <Link href="/politycy" className="text-sm font-semibold text-[var(--color-action-700)] hover:underline">Wyczyść wyszukiwanie →</Link> : undefined}
        />
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4">
          {politicians.map((p) => <PoliticianCard key={p.id} politician={p} />)}
        </div>
      )}
    </main>
  );
}
