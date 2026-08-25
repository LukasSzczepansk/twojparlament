import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AskQuestionForm } from "@/components/features/AskQuestionForm";
import { getPoliticianBySlug } from "@/server/queries";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPoliticianBySlug(slug);
  return { title: data ? `Zadaj pytanie — ${data.politician.fullName}` : "Zadaj pytanie" };
}

export default async function AskQuestionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [data, viewer] = await Promise.all([getPoliticianBySlug(slug), getCurrentUser()]);
  if (!data) notFound();

  return (
    <main className="container-reading pb-12 pt-4 sm:pb-16 sm:pt-7">
      <Link href={`/polityk/${slug}?tab=pytania`} className="inline-flex min-h-9 items-center text-[12px] font-medium text-[var(--color-ink-500)] hover:text-[var(--color-ink-900)]">← Wróć do profilu</Link>
      <header className="tp-page-header border-b-0 pb-4 sm:pb-6">
        <p className="eyebrow">Publiczne pytanie</p>
        <h1 className="tp-page-title mt-2">Zadaj pytanie posłowi</h1>
        <p className="tp-page-lead">Napisz jedno konkretne pytanie. Przed zgłoszeniem do moderacji zobaczysz dokładną treść, która ma zostać opublikowana.</p>
      </header>

      <div className="mb-4 border-l-[3px] border-[var(--color-brand-700)] bg-[var(--color-brand-50)] px-4 py-3 text-[12px] leading-5 text-[var(--color-ink-700)] sm:text-[13px]">
        <strong className="font-semibold text-[var(--color-ink-900)]">Masz pełną kontrolę nad treścią.</strong> Nie musisz zakładać konta. Bez konta potwierdzisz pytanie jednorazowym linkiem e-mail; potem pytanie przechodzi moderację. Nic nie trafia automatycznie do biura poselskiego.
      </div>

      <AskQuestionForm
        politician={{ id: data.politician.id, slug: data.politician.slug, fullName: data.politician.fullName, photoUrl: data.politician.photoUrl, partyShortName: data.politician.partyShortName, districtNumber: data.politician.districtNumber, districtName: data.politician.districtName }}
        viewer={viewer ? { email: viewer.email, name: viewer.name } : null}
      />
    </main>
  );
}
