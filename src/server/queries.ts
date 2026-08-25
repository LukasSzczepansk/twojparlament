import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  answers,
  districts,
  follows,
  institutions,
  interpellations,
  parliamentaryActivity,
  parties,
  politicianAccounts,
  politicianInterpellations,
  politicianRoles,
  politicians,
  questionTopics,
  questions,
  votes,
  votings,
} from "@/db/schema";
import { MIN_QUESTIONS_FOR_RANKING } from "@/lib/constants";

export type PoliticianListItem = {
  id: string;
  slug: string;
  fullName: string;
  photoUrl: string | null;
  verified: boolean;
  roleTitle: string | null;
  partyName: string | null;
  partyShortName: string | null;
  partyColor: string | null;
  districtName: string | null;
  districtNumber: number | null;
  voivodeship: string | null;
  institutionKind: string | null;
  attendancePct: number | null;
  interpellationsCount: number;
  votingsTotal: number | null;
  speechesCount: number;
  committees: unknown;
  totalQuestions: number;
  answeredQuestions: number;
};

const answeredCountSql = sql<number>`count(*) filter (where ${questions.status} = 'answered')`;
const totalCountSql = sql<number>`count(${questions.id})`;

function politicianBaseSelect() {
  return db
    .select({
      id: politicians.id,
      slug: politicians.slug,
      fullName: politicians.fullName,
      photoUrl: sql<string | null>`coalesce(${politicians.photoMiniUrl}, ${politicians.photoUrl})`,
      verified: politicians.verified,
      partyName: parties.name,
      partyShortName: parties.shortName,
      partyColor: parties.color,
      districtName: districts.name,
      districtNumber: districts.number,
      voivodeship: districts.voivodeship,
      institutionKind: institutions.kind,
      attendancePct: sql<number | null>`max(${parliamentaryActivity.votingAttendancePct})`,
      interpellationsCount: sql<number>`coalesce(max(${parliamentaryActivity.interpellations}), 0)`,
      votingsTotal: sql<number | null>`max(${parliamentaryActivity.votingsTotal})`,
      speechesCount: sql<number>`coalesce(max(${parliamentaryActivity.speeches}), 0)`,
      committees: sql<unknown>`max(${parliamentaryActivity.committees}::text)::jsonb`,
      totalQuestions: totalCountSql,
      answeredQuestions: answeredCountSql,
    })
    .from(politicians)
    .leftJoin(parties, eq(politicians.partyId, parties.id))
    .leftJoin(districts, eq(politicians.districtId, districts.id))
    .leftJoin(institutions, eq(politicians.institutionId, institutions.id))
    .leftJoin(parliamentaryActivity, eq(parliamentaryActivity.politicianId, politicians.id))
    .leftJoin(questions, eq(questions.politicianId, politicians.id))
    .groupBy(
      politicians.id,
      parties.name,
      parties.shortName,
      parties.color,
      districts.name,
      districts.number,
      districts.voivodeship,
      institutions.kind,
    );
}

async function attachCurrentRole(items: PoliticianListItem[]): Promise<PoliticianListItem[]> {
  if (items.length === 0) return items;
  const ids = items.map((i) => i.id);
  const roles = await db
    .select({ politicianId: politicianRoles.politicianId, title: politicianRoles.title })
    .from(politicianRoles)
    .where(and(inArray(politicianRoles.politicianId, ids), eq(politicianRoles.isCurrent, true)));
  const byId = new Map(roles.map((r) => [r.politicianId, r.title]));
  return items.map((i) => ({ ...i, roleTitle: byId.get(i.id) ?? null }));
}

export type PoliticianFilters = {
  q?: string;
  partySlug?: string;
  voivodeship?: string;
  districtId?: string;
  institution?: string;
  hasAnswered?: boolean;
  hasPending?: boolean;
  verifiedOnly?: boolean;
  committeeCode?: string;
  sort?: "name" | "attendance" | "interpellations";
};

export async function listPoliticians(filters: PoliticianFilters = {}): Promise<PoliticianListItem[]> {
  const conditions = [eq(politicians.active, true)];
  if (filters.q) {
    const term = `%${filters.q}%`;
    conditions.push(
      or(
        ilike(politicians.fullName, term),
        ilike(parties.name, term),
        ilike(districts.name, term),
        ilike(districts.voivodeship, term),
      ),
    );
  }
  if (filters.partySlug) conditions.push(eq(parties.slug, filters.partySlug));
  if (filters.voivodeship) conditions.push(eq(districts.voivodeship, filters.voivodeship));
  if (filters.districtId) conditions.push(eq(districts.id, filters.districtId));
  if (filters.institution) conditions.push(eq(institutions.kind, filters.institution as never));
  if (filters.verifiedOnly) conditions.push(eq(politicians.verified, true));

  let query = politicianBaseSelect();
  if (conditions.length) query = query.where(and(...conditions)) as typeof query;

  const rows = await query.orderBy(asc(politicians.lastName));
  let items = rows as unknown as PoliticianListItem[];

  if (filters.hasAnswered) items = items.filter((i) => i.answeredQuestions > 0);
  if (filters.hasPending) items = items.filter((i) => i.totalQuestions - i.answeredQuestions > 0);
  if (filters.committeeCode) {
    items = items.filter((item) =>
      Array.isArray(item.committees) &&
      item.committees.some((committee) =>
        Boolean(committee && typeof committee === "object" && (committee as { code?: string }).code === filters.committeeCode),
      ),
    );
  }

  if (filters.sort === "attendance") {
    items.sort((a, b) => Number(b.attendancePct ?? -1) - Number(a.attendancePct ?? -1) || a.fullName.localeCompare(b.fullName, "pl"));
  } else if (filters.sort === "interpellations") {
    items.sort((a, b) => Number(b.interpellationsCount ?? 0) - Number(a.interpellationsCount ?? 0) || a.fullName.localeCompare(b.fullName, "pl"));
  }

  return attachCurrentRole(items);
}

export async function getPoliticianBySlug(slug: string) {
  const rows = await db
    .select({
      id: politicians.id,
      slug: politicians.slug,
      firstName: politicians.firstName,
      secondName: politicians.secondName,
      lastName: politicians.lastName,
      fullName: politicians.fullName,
      active: politicians.active,
      photoUrl: politicians.photoUrl,
      bio: politicians.bio,
      emailPublic: politicians.emailPublic,
      birthDate: politicians.birthDate,
      birthLocation: politicians.birthLocation,
      profession: politicians.profession,
      educationLevel: politicians.educationLevel,
      numberOfVotes: politicians.numberOfVotes,
      externalId: politicians.externalId,
      verified: politicians.verified,
      partyId: politicians.partyId,
      partyName: parties.name,
      partyShortName: parties.shortName,
      partyColor: parties.color,
      districtName: districts.name,
      districtNumber: districts.number,
      voivodeship: districts.voivodeship,
      institutionId: institutions.id,
      institutionName: institutions.name,
      institutionKind: institutions.kind,
    })
    .from(politicians)
    .leftJoin(parties, eq(politicians.partyId, parties.id))
    .leftJoin(districts, eq(politicians.districtId, districts.id))
    .leftJoin(institutions, eq(politicians.institutionId, institutions.id))
    .where(eq(politicians.slug, slug))
    .limit(1);

  const politician = rows[0];
  if (!politician) return null;

  const roles = await db
    .select({ title: politicianRoles.title, startDate: politicianRoles.startDate, isCurrent: politicianRoles.isCurrent })
    .from(politicianRoles)
    .where(eq(politicianRoles.politicianId, politician.id))
    .orderBy(desc(politicianRoles.isCurrent));

  const activityRows = await db
    .select()
    .from(parliamentaryActivity)
    .where(eq(parliamentaryActivity.politicianId, politician.id))
    .limit(1);

  const stats = await db
    .select({
      total: totalCountSql,
      answered: answeredCountSql,
      avgResponseDays: sql<number | null>`avg(extract(epoch from (${questions.answeredAt} - coalesce(${questions.sentAt}, ${questions.submittedAt}))) / 86400) filter (where ${questions.status} = 'answered' and ${questions.answeredAt} is not null)`,
    })
    .from(questions)
    .where(eq(questions.politicianId, politician.id));

  const rawStats = stats[0] ?? { total: 0, answered: 0, avgResponseDays: null };

  return {
    politician,
    roles,
    activity: activityRows[0] ?? null,
    stats: {
      ...rawStats,
      avgResponseDays: rawStats.avgResponseDays !== null ? Math.round(Number(rawStats.avgResponseDays) * 10) / 10 : null,
    },
  };
}

export type PublicQuestionItem = {
  id: string;
  content: string;
  status: string;
  publicAuthorName: string;
  authorCity: string | null;
  submittedAt: Date;
  sentAt: Date | null;
  answeredAt: Date | null;
  politicianId: string;
  politicianSlug: string;
  politicianFullName: string;
  politicianPhotoUrl: string | null;
  partyShortName: string | null;
  districtNumber: number | null;
  districtName: string | null;
  topicName: string | null;
  answerContent: string | null;
  answerPublishedAt: Date | null;
};

const PUBLIC_STATUSES = ["sent_to_politician", "answered"] as const;

function publicQuestionSelect() {
  return db
    .select({
      id: questions.id,
      content: questions.content,
      status: questions.status,
      publicAuthorName: questions.publicAuthorName,
      authorCity: questions.authorCity,
      submittedAt: questions.submittedAt,
      sentAt: questions.sentAt,
      answeredAt: questions.answeredAt,
      politicianId: politicians.id,
      politicianSlug: politicians.slug,
      politicianFullName: politicians.fullName,
      politicianPhotoUrl: politicians.photoUrl,
      partyShortName: parties.shortName,
      districtNumber: districts.number,
      districtName: districts.name,
      topicName: questionTopics.name,
      answerContent: answers.content,
      answerPublishedAt: answers.publishedAt,
    })
    .from(questions)
    .innerJoin(politicians, eq(questions.politicianId, politicians.id))
    .leftJoin(parties, eq(politicians.partyId, parties.id))
    .leftJoin(districts, eq(politicians.districtId, districts.id))
    .leftJoin(questionTopics, eq(questions.topicId, questionTopics.id))
    .leftJoin(answers, eq(answers.questionId, questions.id));
}

export async function listRecentQuestions(limit = 6): Promise<PublicQuestionItem[]> {
  const rows = await publicQuestionSelect()
    .where(inArray(questions.status, PUBLIC_STATUSES))
    .orderBy(desc(questions.submittedAt))
    .limit(limit);
  return rows;
}


export async function listRecentAnsweredQuestions(limit = 4): Promise<PublicQuestionItem[]> {
  return publicQuestionSelect()
    .where(eq(questions.status, "answered"))
    .orderBy(desc(answers.publishedAt))
    .limit(limit);
}

export async function listRecentPendingQuestions(limit = 4): Promise<PublicQuestionItem[]> {
  return publicQuestionSelect()
    .where(eq(questions.status, "sent_to_politician"))
    .orderBy(desc(questions.sentAt))
    .limit(limit);
}

export async function listQuestionsForPolitician(politicianId: string): Promise<PublicQuestionItem[]> {
  const rows = await publicQuestionSelect()
    .where(and(eq(questions.politicianId, politicianId), inArray(questions.status, PUBLIC_STATUSES)))
    .orderBy(desc(questions.submittedAt));
  return rows;
}

export async function getPublicQuestionById(id: string): Promise<PublicQuestionItem | null> {
  const rows = await publicQuestionSelect().where(eq(questions.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function listAllPublicQuestions(filters: { topicSlug?: string; status?: string } = {}) {
  const conditions = [inArray(questions.status, PUBLIC_STATUSES)];
  if (filters.topicSlug) conditions.push(eq(questionTopics.slug, filters.topicSlug));
  if (filters.status) conditions.push(eq(questions.status, filters.status as never));
  const rows = await publicQuestionSelect().where(and(...conditions)).orderBy(desc(questions.submittedAt)).limit(60);
  return rows;
}

export type RankingRowItem = {
  id: string;
  slug: string;
  fullName: string;
  photoUrl: string | null;
  partyShortName: string | null;
  partyColor: string | null;
  districtName: string | null;
  total: number;
  answered: number;
  pct: number;
  avgResponseDays: number | null;
};

export async function getRanking(filters: { partySlug?: string; voivodeship?: string; minQuestions?: number } = {}) {
  const min = filters.minQuestions ?? MIN_QUESTIONS_FOR_RANKING;
  const conditions = [eq(politicians.active, true)];
  if (filters.partySlug) conditions.push(eq(parties.slug, filters.partySlug));
  if (filters.voivodeship) conditions.push(eq(districts.voivodeship, filters.voivodeship));

  let query = db
    .select({
      id: politicians.id,
      slug: politicians.slug,
      fullName: politicians.fullName,
      photoUrl: politicians.photoUrl,
      partyShortName: parties.shortName,
      partyColor: parties.color,
      districtName: districts.name,
      total: totalCountSql,
      answered: answeredCountSql,
      avgResponseDays: sql<number | null>`avg(extract(epoch from (${questions.answeredAt} - coalesce(${questions.sentAt}, ${questions.submittedAt}))) / 86400) filter (where ${questions.status} = 'answered' and ${questions.answeredAt} is not null)`,
    })
    .from(politicians)
    .leftJoin(parties, eq(politicians.partyId, parties.id))
    .leftJoin(districts, eq(politicians.districtId, districts.id))
    .innerJoin(questions, and(eq(questions.politicianId, politicians.id), inArray(questions.status, PUBLIC_STATUSES)))
    .groupBy(politicians.id, parties.shortName, parties.color, districts.name);

  if (conditions.length) query = query.where(and(...conditions)) as typeof query;

  const rows = await query;
  const filtered = rows.filter((r) => r.total >= min);
  const withPct: RankingRowItem[] = filtered.map((r) => ({
    ...r,
    pct: r.total > 0 ? Math.round((r.answered / r.total) * 1000) / 10 : 0,
    avgResponseDays: r.avgResponseDays !== null ? Math.round(Number(r.avgResponseDays) * 10) / 10 : null,
  }));
  withPct.sort((a, b) => b.pct - a.pct || b.answered - a.answered);
  return withPct;
}

export async function getPartyRanking() {
  const rows = await db
    .select({
      partyName: parties.name,
      partyShortName: parties.shortName,
      partyColor: parties.color,
      total: totalCountSql,
      answered: answeredCountSql,
    })
    .from(parties)
    .innerJoin(politicians, and(eq(politicians.partyId, parties.id), eq(politicians.active, true)))
    .innerJoin(questions, and(eq(questions.politicianId, politicians.id), inArray(questions.status, PUBLIC_STATUSES)))
    .groupBy(parties.id);

  return rows
    .filter((r) => r.total > 0)
    .map((r) => ({ ...r, pct: Math.round((r.answered / r.total) * 1000) / 10 }))
    .sort((a, b) => b.pct - a.pct);
}

export async function getTopRespondersMini(limit = 3) {
  const ranking = await getRanking();
  return ranking.slice(0, limit);
}


export async function getSejmComposition() {
  const rows = await db
    .select({
      partyName: parties.name,
      partyShortName: parties.shortName,
      partyColor: parties.color,
      partySlug: parties.slug,
      seats: sql<number>`count(${politicians.id})`,
    })
    .from(politicians)
    .leftJoin(parties, eq(politicians.partyId, parties.id))
    .where(eq(politicians.active, true))
    .groupBy(parties.id, parties.name, parties.shortName, parties.color, parties.slug);

  return rows
    .map((row) => ({ ...row, seats: Number(row.seats) }))
    .sort((a, b) => (a.partyShortName ?? "ZZZ").localeCompare(b.partyShortName ?? "ZZZ", "pl"));
}


export async function getParliamentOverview() {
  const [politicianRows, attendanceRows, votingRows] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(politicians).where(eq(politicians.active, true)),
    db.select({ avg: sql<number | null>`avg(${parliamentaryActivity.votingAttendancePct})` }).from(parliamentaryActivity),
    db
      .select({
        id: votings.id,
        date: votings.date,
        votingNumber: votings.votingNumber,
        sitting: votings.sitting,
      })
      .from(votings)
      .orderBy(desc(votings.date))
      .limit(1),
  ]);

  return {
    activePoliticians: Number(politicianRows[0]?.count ?? 0),
    averageAttendance: attendanceRows[0]?.avg !== null && attendanceRows[0]?.avg !== undefined
      ? Number(attendanceRows[0].avg)
      : null,
    latestVoting: votingRows[0] ?? null,
  };
}

export async function listRecentVotings(limit = 6) {
  return db
    .select({
      id: votings.id,
      date: votings.date,
      sitting: votings.sitting,
      votingNumber: votings.votingNumber,
      title: votings.title,
      topic: votings.topic,
      yes: votings.yes,
      no: votings.no,
      abstain: votings.abstain,
      notParticipating: votings.notParticipating,
      majorityVotes: votings.majorityVotes,
    })
    .from(votings)
    .orderBy(desc(votings.date))
    .limit(limit);
}

export async function listRecentInterpellations(limit = 6) {
  return db
    .select({
      id: interpellations.id,
      num: interpellations.num,
      title: interpellations.title,
      receiptDate: interpellations.receiptDate,
      replyCount: interpellations.replyCount,
      sourceUrl: interpellations.sourceUrl,
    })
    .from(interpellations)
    .orderBy(desc(interpellations.receiptDate))
    .limit(limit);
}

export async function listRecentActivityFeed(limit = 8) {
  const answered = await db
    .select({
      kind: sql<string>`'answered'`,
      at: answers.publishedAt,
      politicianFullName: politicians.fullName,
      politicianSlug: politicians.slug,
      questionId: questions.id,
      content: questions.content,
    })
    .from(answers)
    .innerJoin(questions, eq(answers.questionId, questions.id))
    .innerJoin(politicians, eq(answers.politicianId, politicians.id))
    .orderBy(desc(answers.publishedAt))
    .limit(limit);

  const asked = await db
    .select({
      kind: sql<string>`'asked'`,
      at: questions.sentAt,
      politicianFullName: politicians.fullName,
      politicianSlug: politicians.slug,
      questionId: questions.id,
      content: questions.content,
    })
    .from(questions)
    .innerJoin(politicians, eq(questions.politicianId, politicians.id))
    .where(inArray(questions.status, PUBLIC_STATUSES))
    .orderBy(desc(questions.sentAt))
    .limit(limit);

  const votesFeed = await db
    .select({
      kind: sql<string>`'voting'`,
      at: sql<Date>`${votings.date}::timestamptz`,
      votingId: votings.id,
      title: sql<string>`coalesce(${votings.topic}, ${votings.title})`,
      yes: votings.yes,
      no: votings.no,
      abstain: votings.abstain,
    })
    .from(votings)
    .orderBy(desc(votings.date))
    .limit(limit);

  const interpellationFeed = await db
    .select({
      kind: sql<string>`'interpellation'`,
      at: sql<Date>`${interpellations.receiptDate}::timestamptz`,
      politicianFullName: politicians.fullName,
      politicianSlug: politicians.slug,
      interpellationId: interpellations.id,
      title: interpellations.title,
    })
    .from(politicianInterpellations)
    .innerJoin(interpellations, eq(politicianInterpellations.interpellationId, interpellations.id))
    .innerJoin(politicians, eq(politicianInterpellations.politicianId, politicians.id))
    .where(sql`${interpellations.receiptDate} is not null`)
    .orderBy(desc(interpellations.receiptDate))
    .limit(limit);

  type FeedItem =
    | { type: "answered"; at: Date; politicianFullName: string; politicianSlug: string; questionId: string; content: string }
    | { type: "asked"; at: Date; politicianFullName: string; politicianSlug: string; questionId: string; content: string }
    | { type: "voting"; at: Date; votingId: string; title: string; yes: number | null; no: number | null; abstain: number | null }
    | { type: "interpellation"; at: Date; politicianFullName: string; politicianSlug: string; interpellationId: string; title: string };

  const items: FeedItem[] = [
    ...answered.filter((a) => a.at).map((a) => ({ type: "answered" as const, at: a.at as Date, politicianFullName: a.politicianFullName, politicianSlug: a.politicianSlug, questionId: a.questionId, content: a.content })),
    ...asked.filter((a) => a.at).map((a) => ({ type: "asked" as const, at: a.at as Date, politicianFullName: a.politicianFullName, politicianSlug: a.politicianSlug, questionId: a.questionId, content: a.content })),
    ...votesFeed.map((v) => ({ type: "voting" as const, at: v.at, votingId: v.votingId, title: v.title, yes: v.yes, no: v.no, abstain: v.abstain })),
    ...interpellationFeed.map((v) => ({ type: "interpellation" as const, at: v.at, politicianFullName: v.politicianFullName, politicianSlug: v.politicianSlug, interpellationId: v.interpellationId, title: v.title })),
  ];

  const normalized = items.map((item) => ({ ...item, at: item.at instanceof Date ? item.at : new Date(item.at) }));
  normalized.sort((a, b) => b.at.getTime() - a.at.getTime());
  return normalized.slice(0, limit);
}

export async function findDistrictsByQuery(term: string) {
  const like = `%${term}%`;
  return db
    .select({ id: districts.id, name: districts.name, number: districts.number, voivodeship: districts.voivodeship })
    .from(districts)
    .where(or(ilike(districts.name, like), ilike(districts.voivodeship, like)))
    .limit(5);
}

export async function isFollowing(userId: string, politicianId: string) {
  const rows = await db
    .select({ id: follows.id })
    .from(follows)
    .where(and(eq(follows.userId, userId), eq(follows.politicianId, politicianId)))
    .limit(1);
  return Boolean(rows[0]);
}

export async function listFollowedPoliticianIds(userId: string) {
  const rows = await db.select({ politicianId: follows.politicianId }).from(follows).where(eq(follows.userId, userId));
  return rows.map((r) => r.politicianId);
}

export async function listVoivodeships() {
  const rows = await db
    .selectDistinct({ voivodeship: districts.voivodeship })
    .from(districts);
  return rows.map((r) => r.voivodeship).filter((v): v is string => Boolean(v)).sort();
}

export async function listPartiesAll() {
  return db
    .select({
      id: parties.id,
      slug: parties.slug,
      name: parties.name,
      shortName: parties.shortName,
      color: parties.color,
    })
    .from(parties)
    .orderBy(asc(parties.name));
}

export async function listDistrictsAll() {
  return db
    .select({
      id: districts.id,
      institutionId: districts.institutionId,
      number: districts.number,
      name: districts.name,
      voivodeship: districts.voivodeship,
    })
    .from(districts)
    .orderBy(asc(districts.number));
}

export async function listInstitutionsAll() {
  return db.select().from(institutions);
}

export async function listQuestionTopics() {
  return db.select().from(questionTopics);
}

export async function countPendingForPolitician(politicianId: string) {
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(questions)
    .where(and(eq(questions.politicianId, politicianId), eq(questions.status, "sent_to_politician")));
  return rows[0]?.count ?? 0;
}

export async function listApprovedQuestionsForDelivery() {
  return db
    .select({
      id: questions.id,
      content: questions.content,
      publicAuthorName: questions.publicAuthorName,
      submittedAt: questions.submittedAt,
      approvedAt: questions.approvedAt,
      politicianFullName: politicians.fullName,
      politicianEmail: politicians.emailPublic,
      politicianPhotoUrl: politicians.photoMiniUrl,
      topicName: questionTopics.name,
    })
    .from(questions)
    .innerJoin(politicians, eq(questions.politicianId, politicians.id))
    .leftJoin(questionTopics, eq(questions.topicId, questionTopics.id))
    .where(eq(questions.status, "approved"))
    .orderBy(asc(questions.approvedAt));
}

export async function listRecentlySentQuestionsForModeration(limit = 12) {
  return db
    .select({
      id: questions.id,
      content: questions.content,
      sentAt: questions.sentAt,
      politicianFullName: politicians.fullName,
      politicianEmail: politicians.emailPublic,
    })
    .from(questions)
    .innerJoin(politicians, eq(questions.politicianId, politicians.id))
    .where(inArray(questions.status, ["sent_to_politician", "answered"] as const))
    .orderBy(desc(questions.sentAt))
    .limit(limit);
}

export async function listPendingQuestionsForModeration() {
  const rows = await db
    .select({
      id: questions.id,
      content: questions.content,
      publicAuthorName: questions.publicAuthorName,
      submittedAt: questions.submittedAt,
      politicianFullName: politicians.fullName,
      topicName: questionTopics.name,
    })
    .from(questions)
    .innerJoin(politicians, eq(questions.politicianId, politicians.id))
    .leftJoin(questionTopics, eq(questions.topicId, questionTopics.id))
    .where(inArray(questions.status, ["submitted", "under_review"] as const))
    .orderBy(asc(questions.submittedAt));
  return rows;
}

export async function listQuestionsForPoliticianPanel(politicianId: string) {
  const rows = await db
    .select({
      id: questions.id,
      content: questions.content,
      status: questions.status,
      publicAuthorName: questions.publicAuthorName,
      submittedAt: questions.submittedAt,
      sentAt: questions.sentAt,
      topicName: questionTopics.name,
    })
    .from(questions)
    .leftJoin(questionTopics, eq(questions.topicId, questionTopics.id))
    .where(and(eq(questions.politicianId, politicianId), inArray(questions.status, ["sent_to_politician", "answered"] as const)))
    .orderBy(desc(questions.sentAt));
  return rows;
}

export async function getPoliticianForUser(userId: string) {
  const rows = await db
    .select({ politicianId: politicians.id, slug: politicians.slug, fullName: politicians.fullName, firstName: politicians.firstName })
    .from(politicianAccounts)
    .innerJoin(politicians, eq(politicianAccounts.politicianId, politicians.id))
    .where(eq(politicianAccounts.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function listVotingsForPolitician(politicianId: string, limit = 100) {
  return db
    .select({
      votingId: votings.id,
      sitting: votings.sitting,
      votingNumber: votings.votingNumber,
      title: votings.title,
      topic: votings.topic,
      description: votings.description,
      date: votings.date,
      choice: votes.choice,
      yes: votings.yes,
      no: votings.no,
      abstain: votings.abstain,
      notParticipating: votings.notParticipating,
      totalVoted: votings.totalVoted,
      sourceName: votings.sourceName,
      sourceUrl: votings.sourceUrl,
    })
    .from(votes)
    .innerJoin(votings, eq(votes.votingId, votings.id))
    .where(eq(votes.politicianId, politicianId))
    .orderBy(desc(votings.date))
    .limit(limit);
}

export async function listInterpellationsForPolitician(politicianId: string, limit = 100) {
  return db
    .select({
      id: interpellations.id,
      num: interpellations.num,
      title: interpellations.title,
      receiptDate: interpellations.receiptDate,
      sentDate: interpellations.sentDate,
      recipients: interpellations.recipients,
      replyCount: interpellations.replyCount,
      sourceUrl: interpellations.sourceUrl,
    })
    .from(politicianInterpellations)
    .innerJoin(interpellations, eq(politicianInterpellations.interpellationId, interpellations.id))
    .where(eq(politicianInterpellations.politicianId, politicianId))
    .orderBy(desc(interpellations.receiptDate))
    .limit(limit);
}

export async function getVotingById(id: string) {
  const [voting] = await db.select().from(votings).where(eq(votings.id, id)).limit(1);
  if (!voting) return null;

  const voteRows = await db
    .select({
      politicianId: politicians.id,
      politicianSlug: politicians.slug,
      fullName: politicians.fullName,
      photoUrl: politicians.photoMiniUrl,
      partyShortName: parties.shortName,
      voteClub: votes.club,
      choice: votes.choice,
    })
    .from(votes)
    .innerJoin(politicians, eq(votes.politicianId, politicians.id))
    .leftJoin(parties, eq(politicians.partyId, parties.id))
    .where(eq(votes.votingId, id))
    .orderBy(asc(politicians.lastName));

  const clubMap = new Map<string, { club: string; za: number; przeciw: number; wstrzymal: number; nieobecny: number }>();
  for (const row of voteRows) {
    const club = row.voteClub ?? row.partyShortName ?? "Niezrzeszeni";
    const current = clubMap.get(club) ?? { club, za: 0, przeciw: 0, wstrzymal: 0, nieobecny: 0 };
    if (row.choice === "za") current.za += 1;
    else if (row.choice === "przeciw") current.przeciw += 1;
    else if (row.choice === "wstrzymal") current.wstrzymal += 1;
    else if (row.choice === "nieobecny") current.nieobecny += 1;
    clubMap.set(club, current);
  }

  return { voting, votes: voteRows, clubs: [...clubMap.values()].sort((a, b) => a.club.localeCompare(b.club, "pl")) };
}

export async function listCommitteeOptions() {
  const rows = await db.select({ committees: parliamentaryActivity.committees }).from(parliamentaryActivity);
  const map = new Map<string, string>();
  for (const row of rows) {
    if (!Array.isArray(row.committees)) continue;
    for (const item of row.committees) {
      if (!item || typeof item !== "object") continue;
      const committee = item as { code?: string; name?: string };
      if (committee.code && committee.name) map.set(committee.code, committee.name);
    }
  }
  return [...map.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "pl"));
}

export async function getWeekAgoCutoff() {
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
}

export { gte };
