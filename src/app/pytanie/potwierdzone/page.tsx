import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Potwierdzenie pytania",
  robots: { index: false, follow: false },
};

export default async function QuestionConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; id?: string }>;
}) {
  const params = await searchParams;
  const ok = params.status === "ok";
  const expired = params.status === "expired";

  return (
    <main className="container-reading pb-16 pt-8 sm:pt-12">
      <section className="tp-panel px-5 py-7 sm:px-8 sm:py-9">
        <p className="eyebrow">Potwierdzenie e-mail</p>
        {ok ? (
          <>
            <h1 className="mt-2 text-[28px] font-semibold tracking-[-.03em] text-[var(--color-ink-950)] sm:text-[36px]">
              Pytanie zostało potwierdzone.
            </h1>
            <p className="mt-3 max-w-2xl text-[14px] leading-7 text-[var(--color-ink-600)] sm:text-[15px]">
              Trafiło teraz do moderacji TwojParlament. <strong className="font-semibold text-[var(--color-ink-900)]">Nie zostało automatycznie wysłane do posła.</strong>
            </p>
            <ol className="mt-6 divide-y divide-[var(--color-ink-100)] border-y border-[var(--color-ink-100)] text-[13px] text-[var(--color-ink-600)]">
              <li className="grid grid-cols-[28px_1fr] gap-3 py-3"><span className="font-semibold text-[var(--color-ink-400)]">1</span><span>Moderator sprawdzi treść i zgodność z zasadami.</span></li>
              <li className="grid grid-cols-[28px_1fr] gap-3 py-3"><span className="font-semibold text-[var(--color-ink-400)]">2</span><span>Po akceptacji pytanie może zostać opublikowane.</span></li>
              <li className="grid grid-cols-[28px_1fr] gap-3 py-3"><span className="font-semibold text-[var(--color-ink-400)]">3</span><span>Przekazanie do biura poselskiego pozostaje osobnym, ręcznym krokiem.</span></li>
            </ol>
          </>
        ) : (
          <>
            <h1 className="mt-2 text-[28px] font-semibold tracking-[-.03em] text-[var(--color-ink-950)] sm:text-[36px]">
              {expired ? "Link potwierdzający wygasł." : "Nie udało się potwierdzić pytania."}
            </h1>
            <p className="mt-3 max-w-2xl text-[14px] leading-7 text-[var(--color-ink-600)] sm:text-[15px]">
              {expired
                ? "Dla bezpieczeństwa link działa przez 60 minut. Wróć do profilu posła i wyślij pytanie ponownie."
                : "Link jest nieprawidłowy albo został już użyty. Jeśli pytanie nie trafiło do moderacji, wyślij je ponownie."}
            </p>
          </>
        )}

        <div className="mt-7 flex flex-wrap gap-3 border-t border-[var(--color-ink-100)] pt-5">
          <LinkButton href="/politycy" variant="secondary">Znajdź posła</LinkButton>
          <LinkButton href="/pytania" variant="ghost">Zobacz pytania →</LinkButton>
        </div>
      </section>
    </main>
  );
}
