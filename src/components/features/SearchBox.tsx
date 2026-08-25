"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export function HeroSearch() {
  const router = useRouter();

  function submit(formData: FormData) {
    const q = String(formData.get("q") ?? "").trim();
    router.push(q ? `/politycy?q=${encodeURIComponent(q)}` : "/politycy");
  }

  return (
    <div className="w-full">
      <form
        action={submit}
        className="flex w-full overflow-hidden rounded-[5px] border border-[var(--color-ink-300)] bg-white transition-[border-color,box-shadow] focus-within:border-[var(--color-action-700)] focus-within:shadow-[0_0_0_2px_var(--color-action-50)]"
      >
        <Search className="ml-4 h-[16px] w-[16px] shrink-0 self-center text-[var(--color-ink-400)]" strokeWidth={1.8} />
        <input
          name="q"
          placeholder="Szukaj posła, okręgu lub miejscowości"
          aria-label="Szukaj posła, okręgu lub miejscowości"
          className="h-[46px] min-w-0 flex-1 bg-transparent px-3 text-[16px] text-[var(--color-ink-900)] outline-none placeholder:text-[var(--color-ink-400)] sm:h-[48px] sm:text-[13px]"
        />
        <button
          type="submit"
          className="flex min-w-[64px] shrink-0 items-center justify-center bg-[var(--color-action-700)] px-4 text-[11.5px] font-semibold text-white transition-colors hover:bg-[var(--color-action-800)] sm:min-w-[104px]"
          aria-label="Szukaj posła"
        >
          <span className="hidden sm:inline">Szukaj</span>
          <Search className="h-4 w-4 sm:hidden" strokeWidth={2} />
        </button>
      </form>
      <p className="mt-2 text-[9.5px] leading-4 text-[var(--color-ink-500)]">Np. Rzeszów, okręg 23, Marek Ast</p>
    </div>
  );
}
