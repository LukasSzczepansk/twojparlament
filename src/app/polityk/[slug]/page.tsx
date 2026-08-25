import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Avatar, LinkButton } from "@/components/ui/primitives";
import { FollowButton } from "@/components/features/FollowButton";
import { QuestionStatusBadge } from "@/components/features/StatusBadge";
import { INSTITUTION_LABEL, VOTE_CHOICE_LABEL } from "@/lib/constants";
import { getClubColor } from "@/lib/partyIdentity";
import { formatDate, formatPct, truncate } from "@/lib/utils";
import { getCurrentUser } from "@/lib/auth";
import { getPoliticianBySlug, isFollowing, listInterpellationsForPolitician, listQuestionsForPolitician, listVotingsForPolitician } from "@/server/queries";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }> };
type CommitteeItem = { code?: string; name?: string; role?: string };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPoliticianBySlug(slug);
  if (!data) return { title: "Nie znaleziono polityka" };
  return { title: `${data.politician.fullName} — pytania, głosowania i profil`, description: `Publiczne pytania, głosowania i dane parlamentarne: ${data.politician.fullName}.` };
}

const TABS = [
  ["przeglad", "Przegląd"],
  ["pytania", "Pytania i odpowiedzi"],
  ["glosowania", "Głosowania"],
  ["komisje", "Komisje"],
  ["informacje", "Informacje"],
] as const;

export default async function PoliticianProfilePage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const data = await getPoliticianBySlug(slug);
  if (!data) notFound();

  const { politician, roles, activity, stats } = data;
  const user = await getCurrentUser();
  const [following, questions, votings, interpellations] = await Promise.all([
    user ? isFollowing(user.id, politician.id) : Promise.resolve(false),
    listQuestionsForPolitician(politician.id),
    listVotingsForPolitician(politician.id, 80),
    listInterpellationsForPolitician(politician.id, 40),
  ]);

  const tab = TABS.some(([key]) => key === query.tab) ? query.tab! : "przeglad";
  const currentRole = roles.find((r) => r.isCurrent);
  const roleLabel = currentRole?.title ?? (politician.institutionKind ? `Przedstawiciel — ${INSTITUTION_LABEL[politician.institutionKind]}` : "Poseł na Sejm RP");
  const responsePct = stats.total > 0 ? Math.round((stats.answered / stats.total) * 100) : null;
  const clubColor = getClubColor(politician.partyShortName, politician.partyColor);
  const rawCommittees = activity?.committees;
  const committees: CommitteeItem[] = Array.isArray(rawCommittees)
    ? rawCommittees.filter((item): item is CommitteeItem => Boolean(item && typeof item === "object"))
    : [];

  return (
    <main className="pb-10">
      <div className="container-page hidden pt-4 text-[11px] text-[var(--color-ink-500)] sm:block">
        <Link href="/" className="hover:text-[var(--color-ink-900)]">Strona główna</Link>
        <span className="px-2 text-[var(--color-ink-300)]">/</span>
        <Link href="/politycy" className="hover:text-[var(--color-ink-900)]">Posłowie</Link>
        <span className="px-2 text-[var(--color-ink-300)]">/</span>
        <span>{politician.fullName}</span>
      </div>

      <section className="container-page py-5 sm:py-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-center lg:gap-10">
          <div className="flex items-start gap-4 sm:gap-6">
            <Avatar src={politician.photoUrl} name={politician.fullName} size={124} className="!h-[88px] !w-[88px] shrink-0 border border-[var(--color-ink-200)] bg-white sm:!h-[124px] sm:!w-[124px]" />
            <div className="min-w-0 pt-1">
              <h1 className="text-[27px] font-semibold leading-[1.05] tracking-[-0.03em] text-[var(--color-ink-950)] sm:text-[40px]">{politician.fullName}</h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[var(--color-ink-700)] sm:mt-3 sm:text-[12px]">
                <span className="inline-flex items-center gap-2 font-medium text-[var(--color-ink-900)]"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: clubColor }} aria-hidden />{politician.partyShortName ?? politician.partyName ?? "Niezrzeszony"}</span>
                {politician.partyName && politician.partyName !== politician.partyShortName ? <span className="hidden max-w-[520px] truncate md:inline">{politician.partyName}</span> : null}
              </div>
              <p className="mt-3 text-[13px] font-semibold text-[var(--color-ink-900)] sm:mt-4 sm:text-[14px]">{roleLabel}</p>
              {politician.districtNumber ? <p className="mt-1 text-[13px] text-[var(--color-ink-600)]">Okręg {politician.districtNumber} — {politician.districtName}</p> : null}
              <div className="mt-4 sm:mt-5"><FollowButton politicianId={politician.id} initialFollowing={following} isAuthenticated={Boolean(user)} size="sm" /></div>
            </div>
          </div>

          <aside className="border-t border-[var(--color-ink-200)] pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            {stats.total > 0 ? (
              <>
                <p className="eyebrow">Odpowiedzi na pytania</p>
                <div className="mt-2 flex items-end gap-3">
                  <div className="tabular text-[31px] font-semibold leading-none tracking-[-.04em] text-[var(--color-ink-950)] sm:text-[36px]">{stats.answered} / {stats.total}</div>
                  {responsePct !== null ? <span className="mb-1 text-[12px] font-semibold text-[var(--color-positive-600)]">{responsePct}%</span> : null}
                </div>
                <p className="mt-2 max-w-[280px] text-[11px] leading-4 text-[var(--color-ink-500)]">Tyle publicznych pytań na tym profilu otrzymało odpowiedź.</p>
              </>
            ) : (
              <>
                <p className="eyebrow">Pytania publiczne</p>
                <p className="mt-2 text-[18px] font-semibold leading-6 text-[var(--color-ink-950)]">Nikt jeszcze nie zadał pytania.</p>
                <p className="mt-1.5 max-w-[285px] text-[11px] leading-4 text-[var(--color-ink-500)]">Możesz rozpocząć pierwszą publiczną rozmowę na tym profilu.</p>
              </>
            )}
            <LinkButton href={`/polityk/${politician.slug}/zapytaj`} className="mt-4 w-full" size="md">{stats.total > 0 ? "Zadaj pytanie" : "Zadaj pierwsze pytanie"}</LinkButton>
          </aside>
        </div>
      </section>

      <div className="border-y border-[var(--color-ink-100)] bg-white">
        <nav className="container-page tp-mobile-scroll flex snap-x" aria-label="Sekcje profilu">
          {TABS.map(([key, label]) => (
            <Link
              key={key}
              href={`/polityk/${politician.slug}?tab=${key}`}
              className={`relative snap-start whitespace-nowrap px-4 py-3.5 text-[12px] font-medium transition-colors first:pl-0 sm:px-5 sm:py-4 ${tab === key ? "text-[var(--color-ink-950)]" : "text-[var(--color-ink-500)] hover:text-[var(--color-ink-900)]"}`}
            >
              {label}
              {tab === key ? <span className="absolute inset-x-5 bottom-0 h-[2px] bg-[var(--color-action-700)] first:left-0" aria-hidden /> : null}
            </Link>
          ))}
        </nav>
      </div>

      <section className="container-page py-6 sm:py-8">
        {tab === "przeglad" ? (
          <OverviewTab
            politicianSlug={politician.slug}
            politicianName={politician.fullName}
            politicianPhoto={politician.photoUrl}
            questions={questions.slice(0, 5)}
            votings={votings.slice(0, 5)}
            interpellations={interpellations.slice(0, 4)}
            activity={activity}
            committees={committees}
          />
        ) : null}
        {tab === "pytania" ? <QuestionsTab politicianSlug={politician.slug} politicianName={politician.fullName} politicianPhoto={politician.photoUrl} questions={questions} /> : null}
        {tab === "glosowania" ? <VotingsTab votings={votings} /> : null}
        {tab === "komisje" ? <CommitteesTab committees={committees} /> : null}
        {tab === "informacje" ? <InfoTab data={data} /> : null}
      </section>
    </main>
  );
}

function SectionHead({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-[var(--color-ink-200)] pb-2.5 sm:pb-3">
      <h2 className="text-[19px] font-semibold tracking-[-.02em] text-[var(--color-ink-950)] sm:text-[22px]">{title}</h2>
      {href && linkLabel ? <Link href={href} className="text-[11px] font-semibold text-[var(--color-action-700)] hover:text-[var(--color-action-800)]">{linkLabel} →</Link> : null}
    </div>
  );
}

function OverviewTab({ politicianSlug, politicianName, politicianPhoto, questions, votings, interpellations, activity, committees }: {
  politicianSlug: string;
  politicianName: string;
  politicianPhoto: string | null;
  questions: Awaited<ReturnType<typeof listQuestionsForPolitician>>;
  votings: Awaited<ReturnType<typeof listVotingsForPolitician>>;
  interpellations: Awaited<ReturnType<typeof listInterpellationsForPolitician>>;
  activity: NonNullable<Awaited<ReturnType<typeof getPoliticianBySlug>>>["activity"];
  committees: CommitteeItem[];
}) {
  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <section>
          <SectionHead title="Pytania i odpowiedzi" href={`/polityk/${politicianSlug}?tab=pytania`} linkLabel="Wszystkie pytania" />
          <div className="mt-3 space-y-2.5 sm:mt-4 sm:space-y-3">
            {questions.length ? questions.map((q) => <QuestionBox key={q.id} question={q} />) : <CompactEmptyQuestions politicianSlug={politicianSlug} />}
          </div>
        </section>

        <ProfileSidebar politicianSlug={politicianSlug} politicianName={politicianName} politicianPhoto={politicianPhoto} activity={activity} committees={committees} />
      </div>

      <div className="mt-9 grid gap-8 sm:mt-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,.6fr)] lg:gap-10">
        <section>
          <SectionHead title="Ostatnie głosowania" href={`/polityk/${politicianSlug}?tab=glosowania`} linkLabel="Wszystkie" />
          <div>
            {votings.length ? votings.map((v) => (
              <Link key={v.votingId} href={`/glosowanie/${encodeURIComponent(v.votingId)}`} className="grid gap-3 border-b border-[var(--color-ink-100)] py-3.5 transition-colors hover:bg-[var(--color-paper-50)] sm:grid-cols-[96px_minmax(0,1fr)_105px] sm:px-2">
                <span className="text-[10px] leading-4 text-[var(--color-ink-500)]">{formatDate(v.date)}<br />głos. {v.votingNumber ?? "—"}</span>
                <span className="text-[12px] font-medium leading-[1.45] text-[var(--color-ink-900)]">{truncate(v.topic ?? v.title, 132)}</span>
                <span className={`text-[11px] font-bold uppercase sm:text-right ${voteChoiceClass(v.choice)}`}>{VOTE_CHOICE_LABEL[v.choice] ?? v.choice}</span>
              </Link>
            )) : <p className="py-5 text-[12px] text-[var(--color-ink-500)]">Brak zsynchronizowanych głosowań.</p>}
          </div>
        </section>

        <section>
          <SectionHead title="Interpelacje" />
          <div>
            {interpellations.length ? interpellations.map((i) => (
              <div key={i.id} className="border-b border-[var(--color-ink-100)] py-3.5">
                <p className="text-[11px] font-medium leading-[1.45] text-[var(--color-ink-800)]">{truncate(i.title, 112)}</p>
                <p className="mt-1 text-[10px] text-[var(--color-ink-400)]">{i.receiptDate ? formatDate(i.receiptDate) : ""}</p>
              </div>
            )) : <p className="py-4 text-[12px] text-[var(--color-ink-500)]">Brak danych.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}

function ProfileSidebar({ politicianSlug, politicianName, politicianPhoto, activity, committees }: {
  politicianSlug: string;
  politicianName: string;
  politicianPhoto: string | null;
  activity: NonNullable<Awaited<ReturnType<typeof getPoliticianBySlug>>>["activity"];
  committees: CommitteeItem[];
}) {
  return (
    <aside className="space-y-3 lg:pt-[38px]">
      <div className="hidden rounded-[6px] bg-[var(--color-ink-950)] p-5 text-white lg:block">
        <p className="text-[19px] font-semibold tracking-[-.02em]">Masz pytanie do posła?</p>
        <p className="mt-1 text-[11px] leading-4 text-white/60">Pytanie zostanie opublikowane po moderacji. Nic nie zostanie wysłane bez zatwierdzenia.</p>
        <div className="mt-5 flex items-center gap-3">
          <Avatar src={politicianPhoto} name={politicianName} size={46} className="border border-white/30" />
          <div className="min-w-0"><p className="truncate text-[12px] font-semibold">{politicianName}</p><p className="mt-0.5 text-[10px] text-white/55">Poseł na Sejm RP</p></div>
        </div>
        <LinkButton href={`/polityk/${politicianSlug}/zapytaj`} className="mt-5 w-full rounded-[6px]" size="md">Zadaj pytanie</LinkButton>
      </div>

      <div className="rounded-[6px] border border-[var(--color-ink-200)] bg-white p-4 sm:p-5">
        <h3 className="text-[16px] font-semibold text-[var(--color-ink-900)]">Dane parlamentarne</h3>
        <dl className="mt-3 divide-y divide-[var(--color-ink-100)] text-[11px]">
          <SidebarRow label="Frekwencja" value={activity?.votingAttendancePct !== null && activity?.votingAttendancePct !== undefined ? formatPct(activity.votingAttendancePct) : "—"} />
          <SidebarRow label="Głosowania" value={activity?.votingsTotal?.toLocaleString("pl-PL") ?? "—"} />
          <SidebarRow label="Interpelacje" value={activity?.interpellations?.toLocaleString("pl-PL") ?? "—"} />
          <SidebarRow label="Komisje" value={committees.length ? String(committees.length) : "—"} />
        </dl>
        <Link href={`/polityk/${politicianSlug}?tab=informacje`} className="mt-4 inline-flex text-[11px] font-semibold text-[var(--color-action-700)] hover:text-[var(--color-action-800)]">Pełne informacje →</Link>
      </div>
    </aside>
  );
}

function SidebarRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-4 py-2.5"><dt className="text-[var(--color-ink-600)]">{label}</dt><dd className="tabular font-semibold text-[var(--color-ink-950)]">{value}</dd></div>;
}

function QuestionBox({ question: q }: { question: Awaited<ReturnType<typeof listQuestionsForPolitician>>[number] }) {
  return (
    <Link href={`/pytanie/${q.id}`} className="block rounded-[6px] border border-[var(--color-ink-200)] bg-white transition-colors hover:border-[var(--color-ink-300)] hover:bg-[var(--color-paper-50)]">
      <div className="px-4 py-4">
        <p className="text-[10px] font-medium uppercase tracking-[.045em] text-[var(--color-ink-500)]">Pytanie od {q.publicAuthorName} · {formatDate(q.submittedAt)}</p>
        <h3 className="mt-2 text-[14px] font-semibold leading-[1.45] text-[var(--color-ink-950)]">{q.content}</h3>
      </div>
      <div className="border-t border-[var(--color-ink-100)] px-4 py-3">
        {q.status === "answered" && q.answerContent ? (
          <div>
            <p className="text-[10px] font-semibold text-[var(--color-positive-600)]">Odpowiedziano {q.answerPublishedAt ? formatDate(q.answerPublishedAt) : ""}</p>
            <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-[var(--color-ink-600)]">{q.answerContent}</p>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2"><Avatar src={q.politicianPhotoUrl} name={q.politicianFullName} size={24} /><span className="text-[10px] text-[var(--color-ink-600)]">{q.politicianFullName}</span></div>
            <QuestionStatusBadge status={q.status} submittedAt={q.sentAt ?? q.submittedAt} />
          </div>
        )}
        <div className="mt-2 flex items-center justify-between gap-3 text-[10px] text-[var(--color-ink-500)]"><span>{q.topicName ?? "Sprawy publiczne"}</span><span className="font-semibold text-[var(--color-action-700)]">Zobacz pytanie →</span></div>
      </div>
    </Link>
  );
}

function CompactEmptyQuestions({ politicianSlug }: { politicianSlug: string }) {
  return (
    <div className="tp-empty">
      <p className="eyebrow">Pierwsze pytanie</p>
      <p className="mt-2 text-[15px] font-semibold text-[var(--color-ink-950)]">Ten profil nie ma jeszcze publicznych pytań.</p>
      <p className="mt-1.5 max-w-[590px] text-[12px] leading-5 text-[var(--color-ink-600)]">Zapytaj o konkretne głosowanie, sprawę z okręgu albo działanie posła. Pytanie przed publikacją przejdzie moderację.</p>
      <Link href={`/polityk/${politicianSlug}/zapytaj`} className="mt-3 inline-flex min-h-9 items-center text-[12px] font-semibold text-[var(--color-action-700)] hover:underline">Zadaj pierwsze pytanie →</Link>
    </div>
  );
}

function QuestionsTab({ politicianSlug, politicianName, politicianPhoto, questions }: { politicianSlug: string; politicianName: string; politicianPhoto: string | null; questions: Awaited<ReturnType<typeof listQuestionsForPolitician>> }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <section>
        <SectionHead title={`Pytania do ${politicianName}`} />
        <div className="mt-4 space-y-3">{questions.length ? questions.map((q) => <QuestionBox key={q.id} question={q} />) : <CompactEmptyQuestions politicianSlug={politicianSlug} />}</div>
      </section>
      <aside className="lg:pt-[38px]">
        <div className="hidden rounded-[6px] bg-[var(--color-ink-950)] p-5 text-white lg:block">
          <p className="text-[18px] font-semibold">Masz własne pytanie?</p>
          <div className="mt-4 flex items-center gap-3"><Avatar src={politicianPhoto} name={politicianName} size={44} className="border border-white/30" /><p className="text-[12px] font-semibold">{politicianName}</p></div>
          <LinkButton href={`/polityk/${politicianSlug}/zapytaj`} className="mt-5 w-full rounded-[6px]" size="md">Zadaj pytanie</LinkButton>
        </div>
      </aside>
    </div>
  );
}

function VotingsTab({ votings }: { votings: Awaited<ReturnType<typeof listVotingsForPolitician>> }) {
  return (
    <div className="max-w-[980px]">
      <SectionHead title="Głosowania" />
      <div>
        {votings.length ? votings.map((v) => (
          <Link key={v.votingId} href={`/glosowanie/${encodeURIComponent(v.votingId)}`} className="grid gap-2 border-b border-[var(--color-ink-100)] py-4 hover:bg-[var(--color-paper-50)] sm:grid-cols-[110px_minmax(0,1fr)_130px] sm:gap-3 sm:px-2">
            <div className="text-[10px] leading-4 text-[var(--color-ink-500)]">{formatDate(v.date)}<br />głos. {v.votingNumber ?? "—"}</div>
            <div><h3 className="text-[12px] font-semibold leading-[1.45] text-[var(--color-ink-900)]">{v.topic ?? v.title}</h3><p className="mt-1 text-[10px] text-[var(--color-ink-400)]">Sejm: {v.yes ?? 0} za · {v.no ?? 0} przeciw · {v.abstain ?? 0} wstrz.</p></div>
            <div className="sm:text-right"><span className="eyebrow">Głos posła</span><p className={`mt-1 text-[11px] font-bold uppercase ${voteChoiceClass(v.choice)}`}>{VOTE_CHOICE_LABEL[v.choice] ?? v.choice}</p></div>
          </Link>
        )) : <p className="py-6 text-[12px] text-[var(--color-ink-500)]">Brak zsynchronizowanych głosowań.</p>}
      </div>
    </div>
  );
}

function CommitteesTab({ committees }: { committees: CommitteeItem[] }) {
  return (
    <div className="max-w-[820px]">
      <SectionHead title="Komisje" />
      {committees.length ? <div>{committees.map((c, index) => <div key={`${c.code ?? c.name}-${index}`} className="border-b border-[var(--color-ink-100)] py-4"><p className="text-[12px] font-semibold text-[var(--color-ink-900)]">{c.name ?? c.code ?? "Komisja"}</p>{c.role ? <p className="mt-1 text-[10px] text-[var(--color-ink-500)]">{c.role}</p> : null}</div>)}</div> : <p className="py-6 text-[12px] text-[var(--color-ink-500)]">Brak zapisanych członkostw w komisjach.</p>}
    </div>
  );
}

function InfoTab({ data }: { data: NonNullable<Awaited<ReturnType<typeof getPoliticianBySlug>>> }) {
  const { politician, activity } = data;
  const rows = [
    ["Funkcja", "Poseł na Sejm RP"],
    ["Klub / koło", politician.partyName ?? politician.partyShortName ?? "Niezrzeszony"],
    ["Okręg", politician.districtNumber ? `${politician.districtNumber} — ${politician.districtName}` : "—"],
    ["Województwo", politician.voivodeship ?? "—"],
    ["Głosy w wyborach", politician.numberOfVotes?.toLocaleString("pl-PL") ?? "—"],
    ["Zawód", politician.profession ?? "—"],
    ["Wykształcenie", politician.educationLevel ?? "—"],
    ["E-mail sejmowy", politician.emailPublic ?? "—"],
  ];

  return (
    <div className="max-w-[800px]">
      <SectionHead title="Informacje" />
      <dl>{rows.map(([label, value]) => <div key={label} className="grid gap-1 border-b border-[var(--color-ink-100)] py-3.5 sm:grid-cols-[185px_1fr]"><dt className="text-[11px] text-[var(--color-ink-500)]">{label}</dt><dd className="text-[12px] font-medium text-[var(--color-ink-900)]">{value}</dd></div>)}</dl>
      <div className="mt-5 text-[10px] text-[var(--color-ink-400)]">Źródło danych: Sejm RP{activity?.sourceUpdatedAt ? ` · aktualizacja ${formatDate(activity.sourceUpdatedAt)}` : ""}{activity?.sourceUrl ? <a href={activity.sourceUrl} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1 font-semibold text-[var(--color-brand-800)] hover:underline">Zobacz źródło <ExternalLink className="h-3 w-3" /></a> : null}</div>
    </div>
  );
}

function voteChoiceClass(choice: string) {
  const value = String(choice).toLowerCase();
  if (value === "yes" || value === "za") return "text-[var(--color-positive-600)]";
  if (value === "no" || value === "przeciw") return "text-[var(--color-negative-600)]";
  return "text-[var(--color-brand-800)]";
}
