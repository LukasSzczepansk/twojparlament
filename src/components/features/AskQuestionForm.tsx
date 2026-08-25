"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Button, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { QUESTION_TOPICS } from "@/lib/constants";
import type { AuthorDisplayMode } from "@/types";

const MAX_LENGTH = 1000;
const MIN_LENGTH = 20;

type Viewer = { email: string; name: string | null } | null;
type Politician = {
  id: string;
  slug: string;
  fullName: string;
  photoUrl: string | null;
  partyShortName?: string | null;
  districtNumber?: number | null;
  districtName?: string | null;
};

type Draft = {
  topic?: string;
  content?: string;
  displayMode?: AuthorDisplayMode;
};

export function AskQuestionForm({ politician, viewer }: { politician: Politician; viewer?: Viewer }) {
  const [topic, setTopic] = useState<string>(QUESTION_TOPICS[0]!.slug);
  const [content, setContent] = useState("");
  const [displayMode, setDisplayMode] = useState<AuthorDisplayMode>("first_name_initial");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestCity, setGuestCity] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [preview, setPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [verificationEmailWasSent, setVerificationEmailWasSent] = useState(true);
  const [devVerificationUrl, setDevVerificationUrl] = useState<string | null>(null);
  const router = useRouter();
  const draftHydrated = useRef(false);

  const draftKey = useMemo(() => `tp-question-draft:${politician.id}`, [politician.id]);
  const trimmedContent = content.trim();
  const isGuest = !viewer;
  const publicSignature = displayMode === "anonymous"
    ? "Anonimowo"
    : displayMode === "full_name"
      ? "Imię i nazwisko"
      : "Imię i inicjał nazwiska";

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) return;
      const draft = JSON.parse(raw) as Draft;
      if (draft.content) setContent(draft.content);
      if (draft.topic && QUESTION_TOPICS.some((item) => item.slug === draft.topic)) setTopic(draft.topic);
      if (draft.displayMode && ["full_name", "first_name_initial", "anonymous"].includes(draft.displayMode)) setDisplayMode(draft.displayMode);
    } catch {
      // Uszkodzony szkic nie powinien blokować formularza.
    }
  }, [draftKey]);

  useEffect(() => {
    if (!draftHydrated.current) {
      draftHydrated.current = true;
      return;
    }
    if (done || emailSent) return;
    try {
      const draft: Draft = { topic, content, displayMode };
      window.localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      // localStorage może być wyłączony; formularz nadal działa normalnie.
    }
  }, [content, displayMode, done, draftKey, emailSent, topic]);

  function clearDraft() {
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // no-op
    }
  }

  const canPreview = trimmedContent.length >= MIN_LENGTH && accepted && (!isGuest || (guestName.trim().length >= 2 && guestEmail.includes("@")));

  function openPreview() {
    setError(null);
    if (trimmedContent.length < MIN_LENGTH) return setError(`Pytanie powinno mieć co najmniej ${MIN_LENGTH} znaków.`);
    if (isGuest && guestName.trim().length < 2) return setError("Podaj swoje imię i nazwisko.");
    if (isGuest && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())) return setError("Podaj poprawny adres e-mail.");
    if (!accepted) return setError("Zaakceptuj zasady publikowania pytań.");
    setPreview(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitQuestion() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          politicianId: politician.id,
          topicSlug: topic,
          content: trimmedContent,
          displayMode,
          guestName: isGuest ? guestName.trim() : undefined,
          guestEmail: isGuest ? guestEmail.trim() : undefined,
          guestCity: isGuest ? guestCity.trim() : undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Nie udało się wysłać pytania.");
        return;
      }

      clearDraft();
      if (data.mode === "verification_required") {
        setVerificationEmailWasSent(data.emailSent !== false);
        setDevVerificationUrl(typeof data.devVerificationUrl === "string" ? data.devVerificationUrl : null);
        setEmailSent(true);
      } else {
        setDone(true);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <section className="tp-panel overflow-hidden">
        <StepBar active={4} />
        <div className="px-4 py-6 sm:px-7 sm:py-8">
          <p className="eyebrow">Gotowe</p>
          <h2 className="mt-2 text-[24px] font-semibold tracking-[-.025em] text-[var(--color-ink-950)] sm:text-[30px]">Pytanie trafiło do moderacji.</h2>
          <p className="mt-3 max-w-2xl text-[13px] leading-6 text-[var(--color-ink-600)] sm:text-[15px] sm:leading-7">
            Sprawdzimy, czy pytanie dotyczy działalności publicznej i spełnia zasady serwisu. <strong className="font-semibold text-[var(--color-ink-900)]">Nic nie jest automatycznie wysyłane do biura poselskiego.</strong>
          </p>
          <ModerationSteps />
          <Button variant="secondary" className="mt-6 w-full sm:w-auto" onClick={() => router.push(`/polityk/${politician.slug}?tab=pytania`)}>Wróć do profilu</Button>
        </div>
      </section>
    );
  }

  if (emailSent) {
    return (
      <section className="tp-panel overflow-hidden">
        <StepBar active={3} />
        <div className="px-4 py-6 sm:px-7 sm:py-8">
          <p className="eyebrow">Potwierdzenie e-mail</p>
          <h2 className="mt-2 text-[24px] font-semibold tracking-[-.025em] text-[var(--color-ink-950)] sm:text-[30px]">{verificationEmailWasSent ? "Sprawdź swoją skrzynkę." : "Potwierdź pytanie w trybie developerskim."}</h2>
          <p className="mt-3 max-w-2xl text-[13px] leading-6 text-[var(--color-ink-600)] sm:text-[15px] sm:leading-7">
            {verificationEmailWasSent ? <>Wysłaliśmy jednorazowy link na <strong className="font-semibold text-[var(--color-ink-900)]">{guestEmail.trim()}</strong>. Kliknij go, aby potwierdzić pytanie. Konto nie jest potrzebne.</> : <>Lokalnie nie skonfigurowano wysyłki e-mail. Użyj linku testowego poniżej. Na produkcji pytanie bez wysłania e-maila nie przejdzie dalej.</>}
          </p>

          <div className="mt-6 border-y border-[var(--color-ink-100)] py-4 text-[12px] leading-6 text-[var(--color-ink-600)] sm:text-[13px]">
            <p><strong className="font-semibold text-[var(--color-ink-900)]">Dopiero po kliknięciu linku</strong> pytanie trafi do moderacji.</p>
            <p>Link jest ważny przez 60 minut. Samo potwierdzenie nadal nie wysyła wiadomości do posła.</p>
          </div>

          {devVerificationUrl ? (
            <div className="mt-5 border-l-[3px] border-[var(--color-pending-600)] bg-[var(--color-paper-50)] px-4 py-3 text-[12px] leading-5 text-[var(--color-ink-600)]">
              <p className="font-semibold text-[var(--color-ink-900)]">Tryb developerski</p>
              <p className="mt-1">Resend nie jest skonfigurowany, więc do testów możesz otworzyć link bezpośrednio:</p>
              <a href={devVerificationUrl} className="mt-2 block break-all font-medium text-[var(--color-brand-700)] underline underline-offset-2">Potwierdź testowe pytanie</a>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="secondary" className="w-full sm:w-auto" onClick={() => router.push(`/polityk/${politician.slug}`)}>Wróć do profilu</Button>
          </div>
        </div>
      </section>
    );
  }

  if (preview) {
    return (
      <section className="tp-panel overflow-hidden">
        <StepBar active={2} />
        <div className="px-4 py-5 sm:px-7 sm:py-7">
          <div className="flex items-center gap-3 border-b border-[var(--color-ink-100)] pb-4">
            <Avatar src={politician.photoUrl} name={politician.fullName} size={44} />
            <div className="min-w-0">
              <p className="eyebrow">Finalny podgląd</p>
              <p className="mt-1 truncate text-[13px] font-semibold text-[var(--color-ink-900)]">Pytanie do {politician.fullName}</p>
            </div>
          </div>

          <div className="py-6 sm:py-7">
            <p className="text-[12px] font-semibold uppercase tracking-[.05em] text-[var(--color-ink-500)]">Treść pytania</p>
            <blockquote className="mt-3 border-l-[3px] border-[var(--color-action-700)] pl-4 text-[20px] font-medium leading-8 tracking-[-.015em] text-[var(--color-ink-950)] sm:pl-5 sm:text-[24px] sm:leading-9">{trimmedContent}</blockquote>
          </div>

          <dl className="grid gap-4 border-y border-[var(--color-ink-100)] py-4 text-sm sm:grid-cols-2">
            <div><dt className="text-[11px] text-[var(--color-ink-500)]">Temat</dt><dd className="mt-1 font-semibold text-[var(--color-ink-800)]">{QUESTION_TOPICS.find((item) => item.slug === topic)?.name}</dd></div>
            <div><dt className="text-[11px] text-[var(--color-ink-500)]">Podpis publiczny</dt><dd className="mt-1 font-semibold text-[var(--color-ink-800)]">{publicSignature}</dd></div>
            {isGuest ? <div><dt className="text-[11px] text-[var(--color-ink-500)]">E-mail do potwierdzenia</dt><dd className="mt-1 font-semibold text-[var(--color-ink-800)]">{guestEmail.trim()}</dd><p className="mt-1 text-[10px] text-[var(--color-ink-500)]">Nie będzie publiczny.</p></div> : null}
            {isGuest && guestCity.trim() && displayMode !== "anonymous" ? <div><dt className="text-[11px] text-[var(--color-ink-500)]">Miejscowość przy podpisie</dt><dd className="mt-1 font-semibold text-[var(--color-ink-800)]">{guestCity.trim()}</dd></div> : null}
          </dl>

          <div className="mt-5 border-l-[3px] border-[var(--color-ink-300)] pl-4">
            <p className="text-[13px] font-semibold text-[var(--color-ink-900)]">{isGuest ? "Najpierw potwierdzisz adres e-mail." : "To jest ostatni krok przed moderacją."}</p>
            <p className="mt-1 text-[12px] leading-5 text-[var(--color-ink-600)]">
              {isGuest
                ? "Po kliknięciu wyślemy jednorazowy link. Dopiero jego otwarcie przekazuje pytanie do moderacji. Nie zakładamy Ci konta i nie wysyłamy nic do posła."
                : "Po kliknięciu pytanie trafi do moderatora. Nie zostanie automatycznie wysłane do posła."}
            </p>
          </div>

          {error ? <p role="alert" className="mt-4 text-sm text-[var(--color-negative-600)]">{error}</p> : null}

          <div className="mt-6 grid gap-2 sm:flex sm:flex-wrap">
            <Button variant="secondary" onClick={() => setPreview(false)} className="w-full sm:w-auto">Wróć i edytuj</Button>
            <Button onClick={submitQuestion} disabled={submitting} className="w-full sm:w-auto">
              {submitting ? "Zapisywanie…" : isGuest ? "Wyślij link potwierdzający" : "Potwierdź i wyślij do moderacji"}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="tp-panel overflow-hidden">
      <StepBar active={1} />
      <div className="px-4 py-5 sm:px-7 sm:py-7">
        <div className="flex items-center gap-3 border-b border-[var(--color-ink-100)] pb-4">
          <Avatar src={politician.photoUrl} name={politician.fullName} size={46} />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-[var(--color-ink-900)]">{politician.fullName}</p>
            <p className="mt-0.5 truncate text-[11px] text-[var(--color-ink-500)]">{politician.partyShortName ?? "Poseł na Sejm RP"}{politician.districtNumber ? ` · okręg ${politician.districtNumber}${politician.districtName ? ` — ${politician.districtName}` : ""}` : ""}</p>
          </div>
        </div>

        {isGuest ? (
          <div className="mt-5 border-l-[3px] border-[var(--color-brand-700)] bg-[var(--color-brand-50)] px-4 py-3">
            <p className="text-[13px] font-semibold text-[var(--color-ink-900)]">Nie musisz zakładać konta.</p>
            <p className="mt-1 text-[12px] leading-5 text-[var(--color-ink-600)]">Potrzebujemy tylko adresu e-mail, żeby potwierdzić, że pytanie wysłała prawdziwa osoba. E-mail nie będzie publiczny.</p>
          </div>
        ) : (
          <div className="mt-5 border-y border-[var(--color-ink-100)] py-3 text-[12px] text-[var(--color-ink-600)]">
            Zalogowano jako <strong className="font-semibold text-[var(--color-ink-900)]">{viewer?.email}</strong>. Dodatkowe potwierdzenie e-mail nie jest potrzebne.
          </div>
        )}

        {isGuest ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="Imię i nazwisko" htmlFor="guestName" hint={displayMode === "anonymous" ? "Nie będzie widoczne publicznie." : "Na tej podstawie utworzymy wybrany podpis publiczny."}>
              <Input id="guestName" autoComplete="name" value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Jan Kowalski" maxLength={100} />
            </Field>
            <Field label="Adres e-mail" htmlFor="guestEmail" hint="Tylko do jednorazowego potwierdzenia. Nie będzie publiczny.">
              <Input id="guestEmail" type="email" autoComplete="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} placeholder="ty@example.com" maxLength={254} />
            </Field>
            <Field label="Miejscowość (opcjonalnie)" htmlFor="guestCity" hint="Może pojawić się przy podpisie, jeśli nie wybierzesz anonimowości.">
              <Input id="guestCity" autoComplete="address-level2" value={guestCity} onChange={(e) => setGuestCity(e.target.value)} placeholder="Rzeszów" maxLength={100} />
            </Field>
            <Field label="Jak podpisać pytanie" htmlFor="displayMode">
              <Select id="displayMode" value={displayMode} onChange={(e) => setDisplayMode(e.target.value as AuthorDisplayMode)}>
                <option value="first_name_initial">Imię i inicjał nazwiska</option>
                <option value="full_name">Imię i nazwisko</option>
                <option value="anonymous">Anonimowo publicznie</option>
              </Select>
            </Field>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="Temat" htmlFor="topic-top">
              <Select id="topic-top" value={topic} onChange={(e) => setTopic(e.target.value)}>{QUESTION_TOPICS.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</Select>
            </Field>
            <Field label="Jak podpisać pytanie" htmlFor="displayMode">
              <Select id="displayMode" value={displayMode} onChange={(e) => setDisplayMode(e.target.value as AuthorDisplayMode)}>
                <option value="first_name_initial">Imię i inicjał nazwiska</option>
                <option value="full_name">Imię i nazwisko</option>
                <option value="anonymous">Anonimowo publicznie</option>
              </Select>
            </Field>
          </div>
        )}

        {isGuest ? (
          <div className="mt-5">
            <Field label="Temat" htmlFor="topic">
              <Select id="topic" value={topic} onChange={(e) => setTopic(e.target.value)}>{QUESTION_TOPICS.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</Select>
            </Field>
          </div>
        ) : null}

        <div className="mt-5">
          <Field label="Twoje pytanie" htmlFor="content" hint="Najlepiej: jedna sprawa, jedno konkretne pytanie, bez długiego wstępu.">
            <Textarea id="content" rows={7} maxLength={MAX_LENGTH} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Np. Czy poprze Pan/Pani zmianę…?" className="min-h-[190px] resize-y text-base leading-7" />
            <div className="mt-1 flex items-center justify-between gap-4 text-[11px] text-[var(--color-ink-400)]">
              <span>{trimmedContent.length < MIN_LENGTH ? `Minimum ${MIN_LENGTH} znaków` : "Treść jest wystarczająco długa"}</span>
              <span className="tabular">{content.length}/{MAX_LENGTH}</span>
            </div>
          </Field>
        </div>

        <div className="mt-5 border-y border-[var(--color-ink-100)] py-4">
          <p className="text-[12px] font-semibold text-[var(--color-ink-900)]">Zanim przejdziesz dalej</p>
          <ul className="mt-2 space-y-1 text-[11px] leading-5 text-[var(--color-ink-600)] sm:text-[12px]">
            <li>• pytanie powinno dotyczyć działalności publicznej posła,</li>
            <li>• nie publikuj danych prywatnych, gróźb ani wyzwisk,</li>
            <li>• przed potwierdzeniem zobaczysz dokładny finalny podgląd.</li>
          </ul>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-3 text-[12px] leading-5 text-[var(--color-ink-600)] sm:text-[13px] sm:leading-6">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-action-700)]" />
          <span>Akceptuję zasady publikowania pytań i potwierdzam, że treść dotyczy działalności publicznej.</span>
        </label>

        {error ? <p role="alert" className="mt-4 text-sm text-[var(--color-negative-600)]">{error}</p> : null}

        <div className="mt-6 border-t border-[var(--color-ink-100)] pt-5">
          <p className="mb-3 text-[11px] leading-5 text-[var(--color-ink-500)]">
            <strong className="font-semibold text-[var(--color-ink-800)]">Nic nie zostanie wysłane do posła na tym etapie.</strong> {isGuest ? "Najpierw zobaczysz podgląd, potem potwierdzisz pytanie przez e-mail, a dopiero później trafi ono do moderacji." : "Najpierw zobaczysz podgląd, a później pytanie trafi do moderacji."}
          </p>
          <Button onClick={openPreview} disabled={!canPreview} className="w-full sm:w-auto">Przejdź do finalnego podglądu</Button>
        </div>
      </div>
    </section>
  );
}

function ModerationSteps() {
  return (
    <ol className="mt-6 divide-y divide-[var(--color-ink-100)] border-y border-[var(--color-ink-100)] text-[12px] text-[var(--color-ink-600)] sm:text-[13px]">
      <li className="grid grid-cols-[24px_1fr] gap-3 py-3"><span className="font-semibold text-[var(--color-ink-400)]">1</span><span>Moderator sprawdza treść.</span></li>
      <li className="grid grid-cols-[24px_1fr] gap-3 py-3"><span className="font-semibold text-[var(--color-ink-400)]">2</span><span>Po akceptacji pytanie może zostać opublikowane.</span></li>
      <li className="grid grid-cols-[24px_1fr] gap-3 py-3"><span className="font-semibold text-[var(--color-ink-400)]">3</span><span>Przekazanie pytania do posła odbywa się osobnym, ręcznym krokiem.</span></li>
    </ol>
  );
}

function StepBar({ active }: { active: 1 | 2 | 3 | 4 }) {
  const items = ["Napisz", "Sprawdź", "E-mail", "Moderacja"];
  return (
    <div className="grid grid-cols-4 border-b border-[var(--color-ink-100)] bg-[var(--color-paper-50)]">
      {items.map((label, index) => {
        const step = index + 1;
        const current = active === step;
        const complete = active > step;
        return (
          <div key={label} className={`relative px-1 py-3 text-center text-[9px] font-semibold uppercase tracking-[.03em] sm:px-2 sm:text-[11px] ${current ? "text-[var(--color-ink-950)]" : complete ? "text-[var(--color-positive-600)]" : "text-[var(--color-ink-400)]"}`}>
            <span className="mr-1 tabular">{step}.</span>{label}
            {current ? <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--color-action-700)]" aria-hidden /> : null}
          </div>
        );
      })}
    </div>
  );
}
