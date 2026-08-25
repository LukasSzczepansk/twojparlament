import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { EmptyState, LinkButton } from "@/components/ui/primitives";
import { QuestionCard } from "@/components/features/QuestionCard";
import { getCurrentUser } from "@/lib/auth";
import { listFollowedPoliticianIds, listAllPublicQuestions } from "@/server/queries";
import { politicians as politiciansTable } from "@/db/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Dla Ciebie" };

export default async function ForYouPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/logowanie?next=/dla-ciebie");

  const followedIds = await listFollowedPoliticianIds(user.id);

  if (followedIds.length === 0) {
    return (
      <main className="container-page max-w-2xl py-10">
        <h1 className="text-2xl font-bold text-[var(--color-ink-950)]">Dla Ciebie</h1>
        <div className="mt-6">
          <EmptyState
            title="Nie obserwujesz jeszcze żadnego polityka"
            description="Zacznij obserwować przedstawicieli, aby widzieć tutaj ich pytania i odpowiedzi."
            action={<LinkButton href="/politycy">Znajdź polityków</LinkButton>}
          />
        </div>
      </main>
    );
  }

  const followedNames = await db
    .select({ id: politiciansTable.id })
    .from(politiciansTable)
    .where(inArray(politiciansTable.id, followedIds));

  const allQuestions = await listAllPublicQuestions();
  const followedSet = new Set(followedNames.map((p) => p.id));
  const feed = allQuestions.filter((q) => followedSet.has(q.politicianId));

  return (
    <main className="container-page max-w-4xl py-8 sm:py-10">
      <h1 className="text-2xl font-bold text-[var(--color-ink-950)]">Dla Ciebie</h1>
      <p className="mt-2 text-[var(--color-ink-600)]">Chronologiczny feed z profili, które obserwujesz — bez algorytmu.</p>

      {feed.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Brak jeszcze aktywności obserwowanych polityków" />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {feed.map((q) => (
            <QuestionCard key={q.id} question={q} />
          ))}
        </div>
      )}
    </main>
  );
}
