"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Select } from "@/components/ui/primitives";

export type FilterOption = { value: string; label: string };

export function FilterBar({ parties, voivodeships, committees = [], districts = [] }: { parties: FilterOption[]; voivodeships: FilterOption[]; committees?: FilterOption[]; districts?: FilterOption[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const activeFilters = ["partia", "okreg", "woj", "komisja", "aktywnosc", "sort"].filter((key) => {
    const value = searchParams.get(key);
    return Boolean(value && !(key === "sort" && value === "name"));
  }).length;

  useEffect(() => setMobileFiltersOpen(false), [pathname, searchParams]);

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    value ? params.set(key, value) : params.delete(key);
    router.push(`${pathname}${params.size ? `?${params.toString()}` : ""}`);
  }

  function clearFilters() {
    const q = searchParams.get("q");
    router.push(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname);
  }

  function onSearch(formData: FormData) {
    updateParam("q", String(formData.get("q") ?? "").trim());
  }

  const selectFields = (
    <>
      <Select value={searchParams.get("partia") ?? ""} onChange={(e) => updateParam("partia", e.target.value)}>
        <option value="">Klub / koło</option>
        {parties.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
      </Select>
      <Select value={searchParams.get("okreg") ?? ""} onChange={(e) => updateParam("okreg", e.target.value)}>
        <option value="">Okręg wyborczy</option>
        {districts.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
      </Select>
      <Select value={searchParams.get("woj") ?? ""} onChange={(e) => updateParam("woj", e.target.value)}>
        <option value="">Województwo</option>
        {voivodeships.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
      </Select>
      <Select value={searchParams.get("komisja") ?? ""} onChange={(e) => updateParam("komisja", e.target.value)}>
        <option value="">Wszystkie komisje</option>
        {committees.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
      </Select>
      <Select value={searchParams.get("aktywnosc") ?? ""} onChange={(e) => updateParam("aktywnosc", e.target.value)}>
        <option value="">Dowolna aktywność</option>
        <option value="odpowiedzial">Odpowiedział na pytania</option>
        <option value="oczekuje">Ma pytania oczekujące</option>
        <option value="zweryfikowany">Profil zweryfikowany</option>
      </Select>
      <Select value={searchParams.get("sort") ?? "name"} onChange={(e) => updateParam("sort", e.target.value)}>
        <option value="name">Nazwisko A–Z</option>
        <option value="attendance">Najwyższa frekwencja</option>
        <option value="interpellations">Najwięcej interpelacji</option>
      </Select>
    </>
  );

  return (
    <section className="border-y border-[var(--color-ink-200)] py-3" aria-label="Filtry posłów">
      <div className="flex gap-2">
        <form action={onSearch} className="flex h-11 min-w-0 flex-1 rounded-[5px] border border-[var(--color-ink-200)] bg-white focus-within:border-[var(--color-brand-700)] focus-within:ring-2 focus-within:ring-[var(--color-brand-100)] md:max-w-[360px]">
          <Search className="ml-3 mr-2 h-4 w-4 self-center text-[var(--color-ink-400)]" />
          <input name="q" defaultValue={searchParams.get("q") ?? ""} placeholder="Nazwisko, miejscowość lub okręg" className="min-w-0 flex-1 bg-transparent pr-3 text-sm outline-none placeholder:text-[var(--color-ink-400)]" />
        </form>

        <button type="button" onClick={() => setMobileFiltersOpen(true)} className="flex h-11 shrink-0 items-center gap-2 rounded-[5px] border border-[var(--color-ink-200)] bg-white px-3 text-[13px] font-semibold text-[var(--color-ink-800)] md:hidden">
          <SlidersHorizontal className="h-4 w-4" /> Filtry{activeFilters ? ` (${activeFilters})` : ""}
        </button>
      </div>

      <div className="mt-3 hidden grid-cols-3 gap-2 md:grid xl:grid-cols-6">{selectFields}</div>

      {activeFilters ? <div className="mt-2 hidden items-center justify-end md:flex"><button type="button" onClick={clearFilters} className="text-[11px] font-medium text-[var(--color-ink-500)] hover:text-[var(--color-action-700)]">Wyczyść filtry</button></div> : null}

      {mobileFiltersOpen ? (
        <div className="fixed inset-0 z-50 bg-black/20 md:hidden" role="dialog" aria-modal="true" aria-label="Filtry posłów" onMouseDown={(e) => { if (e.target === e.currentTarget) setMobileFiltersOpen(false); }}>
          <div className="absolute inset-x-0 bottom-0 max-h-[82dvh] overflow-y-auto rounded-t-[10px] border-t border-[var(--color-ink-200)] bg-white px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_30px_rgba(17,24,39,.14)]">
            <div className="mx-auto max-w-xl">
              <div className="flex items-center justify-between border-b border-[var(--color-ink-100)] pb-3">
                <div><p className="text-[15px] font-semibold text-[var(--color-ink-950)]">Filtry posłów</p><p className="mt-0.5 text-[11px] text-[var(--color-ink-500)]">Wyniki aktualizują się po wyborze.</p></div>
                <button type="button" onClick={() => setMobileFiltersOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-[5px] text-[var(--color-ink-600)]" aria-label="Zamknij filtry"><X className="h-5 w-5" /></button>
              </div>
              <div className="grid gap-3 py-4">{selectFields}</div>
              <div className="grid grid-cols-2 gap-2 border-t border-[var(--color-ink-100)] pt-3">
                <button type="button" onClick={clearFilters} disabled={!activeFilters} className="min-h-11 rounded-[5px] border border-[var(--color-ink-200)] text-sm font-medium text-[var(--color-ink-700)] disabled:opacity-40">Wyczyść</button>
                <button type="button" onClick={() => setMobileFiltersOpen(false)} className="min-h-11 rounded-[5px] bg-[var(--color-ink-950)] text-sm font-semibold text-white">Pokaż wyniki</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
