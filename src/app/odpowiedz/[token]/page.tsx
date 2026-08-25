import type { Metadata } from "next";
import { CheckCircle2, Clock3, Link2Off, ShieldCheck } from "lucide-react";
import { Avatar, LinkButton } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import { getPublicAnswerContext } from "@/server/questionDelivery";
import { AnswerByTokenForm } from "./AnswerByTokenForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Odpowiedz na pytanie" };

export default async function PublicAnswerPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const context = await getPublicAnswerContext(token);

  if (context.state === "invalid") {
    return <LinkState icon={<Link2Off className="h-6 w-6" />} title="Ten link jest nieprawidłowy" description="Sprawdź, czy został skopiowany w całości. Jeśli problem się powtarza, skontaktuj się z TwojParlament.pl." />;
  }
  if (context.state === "expired") {
    return <LinkState icon={<Clock3 className="h-6 w-6" />} title="Ten link wygasł" description="Ze względów bezpieczeństwa link do odpowiedzi jest ważny przez ograniczony czas. Poproś zespół TwojParlament.pl o ponowne wysłanie pytania." />;
  }
  if (context.state === "used") {
    return <LinkState icon={<CheckCircle2 className="h-6 w-6" />} title="Odpowiedź została już opublikowana" description="Ten link był jednorazowy i nie jest już aktywny." action={context.questionId ? <LinkButton href={`/pytanie/${context.questionId}`} variant="secondary">Zobacz publiczne pytanie</LinkButton> : undefined} />;
  }

  return (
    <main className="container-page max-w-2xl py-10 sm:py-14">
      <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-[var(--color-positive-600)]">
        <ShieldCheck className="h-4 w-4" /> Bezpieczny link odpowiedzi • bez logowania
      </div>

      <article className="rounded-2xl border border-[var(--color-ink-100)] bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div className="flex items-center gap-3 border-b border-[var(--color-ink-100)] pb-5">
          <Avatar src={context.politicianPhotoUrl} name={context.politicianName} size={52} />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-ink-400)]">Pytanie skierowane do</p>
            <h1 className="mt-1 text-xl font-bold text-[var(--color-ink-950)]">{context.politicianName}</h1>
          </div>
        </div>

        <section className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-ink-400)]">Publiczne pytanie</p>
          <blockquote className="mt-3 border-l-4 border-[var(--color-action-500)] pl-4 text-lg font-semibold leading-relaxed text-[var(--color-ink-950)]">
            {context.questionContent}
          </blockquote>
          <p className="mt-3 text-sm text-[var(--color-ink-500)]">
            {context.publicAuthorName} • {formatDate(context.submittedAt)}
          </p>
        </section>

        <AnswerByTokenForm token={token} />
      </article>
    </main>
  );
}

function LinkState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <main className="container-page flex min-h-[65vh] max-w-xl items-center py-14">
      <div className="w-full rounded-2xl border border-[var(--color-ink-100)] bg-white p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-paper-100)] text-[var(--color-ink-600)]">{icon}</div>
        <h1 className="mt-5 text-xl font-bold text-[var(--color-ink-950)]">{title}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--color-ink-500)]">{description}</p>
        {action ? <div className="mt-5">{action}</div> : null}
      </div>
    </main>
  );
}
