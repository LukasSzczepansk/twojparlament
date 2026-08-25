import type { Metadata } from "next";
import Link from "next/link";
import { MIN_QUESTIONS_FOR_RANKING } from "@/lib/constants";

export const metadata: Metadata = { title: "O projekcie", description: "Jak działa TwójParlament, skąd pochodzą dane i jak moderujemy pytania." };

const NAV = [
  ["misja", "Czym jest projekt"], ["zrodla", "Źródła danych"], ["moderacja", "Moderacja"], ["metodologia", "Metodologia"], ["weryfikacja", "Weryfikacja profilu"], ["kontakt", "Kontakt"],
] as const;

export default function AboutPage() {
  return (
    <main className="container-page py-7 sm:py-12">
      <div className="grid gap-10 lg:grid-cols-[230px_minmax(0,760px)] lg:gap-16">
        <aside className="hidden lg:block"><p className="eyebrow">O projekcie</p><nav className="mt-4 border-t border-[var(--color-ink-200)]">{NAV.map(([id, label]) => <a key={id} href={`#${id}`} className="block border-b border-[var(--color-ink-100)] py-2.5 text-[13px] text-[var(--color-ink-600)] hover:text-[var(--color-ink-950)]">{label}</a>)}</nav></aside>
        <article>
          <p className="eyebrow lg:hidden">O projekcie</p>
          <h1 className="tp-page-title mt-2">TwójParlament</h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-7 text-[var(--color-ink-700)] sm:text-[18px] sm:leading-8">Niezależny serwis do sprawdzania pracy Sejmu i zadawania publicznych pytań posłom.</p>

          <Section id="misja" title="Czym jest projekt"><p>Nie jesteśmy medium, partią polityczną ani instytucją państwową. Pokazujemy publiczne dane o posłach, głosowaniach i aktywności. Nie publikujemy ocen ani komentarza redakcyjnego.</p></Section>
          <Section id="zrodla" title="Źródła danych"><p>Dane parlamentarne pobieramy z oficjalnych źródeł Sejmu RP. Na stronach głosowań i profilach pokazujemy źródło oraz, gdy jest dostępna, datę ostatniej synchronizacji.</p><p>Treści pytań pochodzą od użytkowników TwojParlament. Odpowiedzi są publikowane jako odpowiedzi przypisane do konkretnego posła.</p></Section>
          <Section id="moderacja" title="Moderacja pytań"><p>Każde pytanie trafia najpierw do moderacji. Sprawdzamy wyłącznie zgodność z zasadami: związek z działalnością publiczną, brak gróźb i wyzwisk, brak danych prywatnych, brak spamu oraz powtórzeń.</p><p>Moderator nie zmienia sensu pytania. Po zatwierdzeniu pytanie nie jest automatycznie wysyłane do posła — przekazanie do biura jest osobnym, ręcznym krokiem moderatora.</p></Section>
          <Section id="metodologia" title="Metodologia"><p>Odsetek odpowiedzi liczymy wyłącznie dla pytań opublikowanych na platformie. W rankingu głównym polityk jest uwzględniany dopiero po otrzymaniu co najmniej {MIN_QUESTIONS_FOR_RANKING} pytań.</p><p>Frekwencja, liczby głosowań, interpelacji i wystąpień pochodzą z danych Sejmu i nie są oceną jakości pracy posła.</p></Section>
          <Section id="weryfikacja" title="Weryfikacja profilu"><p>Profil może zostać zweryfikowany po potwierdzeniu dostępu do oficjalnego adresu e-mail powiązanego z działalnością publiczną. Brak weryfikacji nie oznacza, że dane profilu są nieprawdziwe — podstawowe informacje pochodzą ze źródeł publicznych.</p></Section>
          <Section id="kontakt" title="Kontakt"><p>Znalazłeś błąd w danych lub chcesz zgłosić uwagę? Napisz na <a className="font-medium text-[var(--color-action-700)] hover:underline" href="mailto:kontakt@twojparlament.pl">kontakt@twojparlament.pl</a>.</p><p className="mt-4"><Link href="/politycy" className="font-medium text-[var(--color-ink-800)] hover:underline">Przejdź do listy posłów →</Link></p></Section>
        </article>
      </div>
    </main>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return <section id={id} className="mt-8 scroll-mt-24 border-t border-[var(--color-ink-200)] pt-5 sm:mt-10 sm:pt-6"><h2 className="text-[20px] font-semibold tracking-[-.02em] text-[var(--color-ink-950)] sm:text-[24px]">{title}</h2><div className="mt-3 space-y-3 text-[13px] leading-6 text-[var(--color-ink-600)] sm:text-[15px] sm:leading-7">{children}</div></section>;
}
