import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/ui/primitives";
import { getCurrentUser } from "@/lib/auth";
import { getPoliticianForUser, listQuestionsForPoliticianPanel, countPendingForPolitician } from "@/server/queries";
import { PanelQuestionList } from "./PanelQuestionList";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Panel polityka" };

export default async function PanelPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/logowanie?next=/panel");
  if (user.role !== "politician") redirect("/");

  const politician = await getPoliticianForUser(user.id);
  if (!politician) {
    return (
      <main className="container-page max-w-2xl py-10">
        <EmptyState
          title="Twoje konto nie jest jeszcze powiązane z profilem"
          description="Skontaktuj się z zespołem TwojParlament.pl, aby dokończyć weryfikację profilu."
        />
      </main>
    );
  }

  const [pendingCount, questions] = await Promise.all([
    countPendingForPolitician(politician.politicianId),
    listQuestionsForPoliticianPanel(politician.politicianId),
  ]);

  return (
    <main className="container-page max-w-3xl py-8 sm:py-10">
      <h1 className="text-2xl font-bold text-[var(--color-ink-950)]">Dzień dobry, {politician.firstName}</h1>
      <p className="mt-2 text-[var(--color-ink-600)]">
        {pendingCount === 0 ? "Nie masz obecnie żadnych pytań oczekujących na odpowiedź." : `${pendingCount} ${pendingCount === 1 ? "pytanie oczekuje" : "pytań oczekuje"} na odpowiedź.`}
      </p>

      <div className="mt-8">
        <PanelQuestionList questions={questions} />
      </div>
    </main>
  );
}
