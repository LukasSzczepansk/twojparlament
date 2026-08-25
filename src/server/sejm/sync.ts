import { and, eq, inArray, like, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  districts,
  institutions,
  interpellations,
  parliamentaryActivity,
  parties,
  politicianInterpellations,
  politicianRoles,
  politicians,
  votes,
  votings,
} from "../../db/schema";
import {
  getSejmInterpellationSourceUrl,
  getSejmMpPhotoUrl,
  getSejmMpSourceUrl,
  getSejmVoting,
  getSejmVotingSourceUrl,
  getSejmVotingStats,
  listSejmClubs,
  listSejmCommittees,
  listSejmInterpellations,
  listSejmMps,
  listSejmProceedings,
  listSejmVotings,
} from "./client";
import type { SejmCommittee, SejmMp, SejmVoting, SyncedCommittee } from "./types";

type Db = typeof import("../../db")["db"];

type SyncOptions = {
  term?: number;
  cleanupDemo?: boolean;
  syncVotingStats?: boolean;
  syncActivity?: boolean;
  fullVotingHistory?: boolean;
  recentProceedings?: number;
  syncInterpellations?: boolean;
};

function slugify(input: string) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function sourceExternalId(term: number, leg: number) {
  return `sejm:${term}:${leg}`;
}

function buildCommitteesByMp(committees: SejmCommittee[]) {
  const byMp = new Map<number, SyncedCommittee[]>();

  for (const committee of committees) {
    for (const member of committee.members ?? []) {
      // Członkostwo z wygaszonym mandatem nie powinno być prezentowane jako bieżące.
      if (member.mandateExpired) continue;
      const current = byMp.get(member.id) ?? [];
      current.push({
        code: committee.code,
        name: committee.name,
        function: member.function ?? null,
        type: committee.type ?? null,
      });
      byMp.set(member.id, current);
    }
  }

  return byMp;
}

function aggregateVotingStats(rows: Awaited<ReturnType<typeof getSejmVotingStats>>) {
  const totals = rows.reduce(
    (acc, row) => {
      acc.total += Number(row.numVotings ?? 0);
      acc.voted += Number(row.numVoted ?? 0);
      acc.missed += Number(row.numMissed ?? 0);
      return acc;
    },
    { total: 0, voted: 0, missed: 0 },
  );

  return {
    ...totals,
    attendancePct: totals.total > 0 ? Math.round((totals.voted / totals.total) * 1000) / 10 : null,
  };
}

async function mapLimit<T>(items: T[], limit: number, worker: (item: T, index: number) => Promise<void>) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      await worker(items[index]!, index);
    }
  });
  await Promise.all(runners);
}


type VoteChoice = "za" | "przeciw" | "wstrzymal" | "nieobecny" | "obecny" | "glos_wazny" | "przeciw_wszystkim";

function mapVoteChoice(value: string | null | undefined): VoteChoice | null {
  switch ((value ?? "").toUpperCase()) {
    case "YES":
      return "za";
    case "NO":
      return "przeciw";
    case "ABSTAIN":
      return "wstrzymal";
    case "NOT_PARTICIPATING":
    case "ABSENT":
      return "nieobecny";
    case "PRESENT":
      return "obecny";
    case "VOTE_VALID":
      return "glos_wazny";
    case "AGAINST_ALL":
      return "przeciw_wszystkim";
    default:
      return null;
  }
}

function votingDbId(term: number, sitting: number, votingNumber: number) {
  return `sejm:${term}:voting:${sitting}:${votingNumber}`;
}

async function syncVotingHistory(
  db: Db,
  args: {
    term: number;
    institutionId: string;
    politicianDbIdByLeg: Map<number, string>;
    fullHistory: boolean;
    recentProceedings: number;
  },
) {
  const proceedings = await listSejmProceedings(args.term);
  const today = new Date().toISOString().slice(0, 10);
  const completed = proceedings
    .filter((p) => p.number > 0 && (p.dates ?? []).some((date) => date <= today))
    .sort((a, b) => a.number - b.number);
  const selected = args.fullHistory ? completed : completed.slice(-args.recentProceedings);

  let votingCount = 0;
  let voteCount = 0;
  let failed = 0;

  for (const proceeding of selected) {
    let summaries: SejmVoting[] = [];
    try {
      summaries = await listSejmVotings(args.term, proceeding.number);
    } catch (error) {
      console.warn(`   ! głosowania posiedzenia ${proceeding.number}: ${error instanceof Error ? error.message : String(error)}`);
      failed += 1;
      continue;
    }

    await mapLimit(summaries, 6, async (summary) => {
      try {
        const detail = summary.votes ? summary : await getSejmVoting(args.term, proceeding.number, summary.votingNumber);
        const id = votingDbId(args.term, proceeding.number, summary.votingNumber);
        await db
          .insert(votings)
          .values({
            id,
            institutionId: args.institutionId,
            term: args.term,
            sitting: proceeding.number,
            sittingDay: detail.sittingDay ?? summary.sittingDay ?? null,
            votingNumber: summary.votingNumber,
            title: detail.title || summary.title || `Głosowanie nr ${summary.votingNumber}`,
            topic: detail.topic ?? summary.topic ?? null,
            description: detail.description ?? summary.description ?? null,
            kind: detail.kind ?? summary.kind ?? null,
            date: detail.date || summary.date,
            yes: detail.yes ?? summary.yes ?? null,
            no: detail.no ?? summary.no ?? null,
            abstain: detail.abstain ?? summary.abstain ?? null,
            notParticipating: detail.notParticipating ?? summary.notParticipating ?? null,
            totalVoted: detail.totalVoted ?? summary.totalVoted ?? null,
            majorityType: detail.majorityType ?? summary.majorityType ?? null,
            majorityVotes: detail.majorityVotes ?? summary.majorityVotes ?? null,
            sourceName: "API Sejmu RP",
            sourceUrl: getSejmVotingSourceUrl(args.term, proceeding.number, summary.votingNumber),
          })
          .onConflictDoUpdate({
            target: votings.id,
            set: {
              title: detail.title || summary.title || `Głosowanie nr ${summary.votingNumber}`,
              topic: detail.topic ?? summary.topic ?? null,
              description: detail.description ?? summary.description ?? null,
              kind: detail.kind ?? summary.kind ?? null,
              date: detail.date || summary.date,
              sittingDay: detail.sittingDay ?? summary.sittingDay ?? null,
              yes: detail.yes ?? summary.yes ?? null,
              no: detail.no ?? summary.no ?? null,
              abstain: detail.abstain ?? summary.abstain ?? null,
              notParticipating: detail.notParticipating ?? summary.notParticipating ?? null,
              totalVoted: detail.totalVoted ?? summary.totalVoted ?? null,
              majorityType: detail.majorityType ?? summary.majorityType ?? null,
              majorityVotes: detail.majorityVotes ?? summary.majorityVotes ?? null,
              sourceName: "API Sejmu RP",
              sourceUrl: getSejmVotingSourceUrl(args.term, proceeding.number, summary.votingNumber),
            },
          });

        const voteRows = (detail.votes ?? [])
          .map((row) => {
            const politicianId = args.politicianDbIdByLeg.get(Number(row.MP));
            const choice = mapVoteChoice(row.vote);
            if (!politicianId || !choice) return null;
            return { id: nanoid(), votingId: id, politicianId, club: row.club ?? null, choice };
          })
          .filter((row): row is NonNullable<typeof row> => Boolean(row));

        await db.delete(votes).where(eq(votes.votingId, id));
        if (voteRows.length > 0) {
          await db.insert(votes).values(voteRows);
        }

        votingCount += 1;
        voteCount += voteRows.length;
      } catch (error) {
        failed += 1;
        console.warn(`   ! głosowanie ${proceeding.number}/${summary.votingNumber}: ${error instanceof Error ? error.message : String(error)}`);
      }
    });

    console.log(`   ✓ posiedzenie ${proceeding.number}: ${summaries.length} głosowań`);
  }

  return { proceedings: selected.length, votingCount, voteCount, failed };
}

async function syncAllInterpellations(
  db: Db,
  args: { term: number; institutionId: string; politicianDbIdByLeg: Map<number, string> },
) {
  const pageSize = 100;
  let offset = 0;
  let total = 0;
  const countByPolitician = new Map<string, number>();

  while (true) {
    const rows = await listSejmInterpellations(args.term, { offset, limit: pageSize, sortBy: "num" });
    if (rows.length === 0) break;

    const interpellationRows = rows.map((item) => {
      const id = `sejm:${args.term}:interpellation:${item.num}`;
      const webLink = item.links?.find((link) => link.rel === "web-description")?.href;
      const recipients = (item.recipientDetails ?? []).map((recipient) => recipient.name).filter(Boolean);
      return {
        id,
        institutionId: args.institutionId,
        term: args.term,
        num: item.num,
        title: item.title,
        receiptDate: item.receiptDate ?? null,
        sentDate: item.sentDate ?? item.recipientDetails?.[0]?.sent ?? null,
        recipients,
        replyCount: item.replies?.length ?? 0,
        lastModified: item.lastModified ?? null,
        sourceUrl: webLink ?? getSejmInterpellationSourceUrl(args.term, item.num),
        updatedAt: new Date(),
      };
    });

    if (interpellationRows.length > 0) {
      await db
        .insert(interpellations)
        .values(interpellationRows)
        .onConflictDoUpdate({
          target: interpellations.id,
          set: {
            title: sql`excluded.title`,
            receiptDate: sql`excluded.receipt_date`,
            sentDate: sql`excluded.sent_date`,
            recipients: sql`excluded.recipients`,
            replyCount: sql`excluded.reply_count`,
            lastModified: sql`excluded.last_modified`,
            sourceUrl: sql`excluded.source_url`,
            updatedAt: new Date(),
          },
        });
    }

    const linkRows: Array<{ id: string; politicianId: string; interpellationId: string }> = [];
    const seenLinks = new Set<string>();
    for (const item of rows) {
      const interpellationId = `sejm:${args.term}:interpellation:${item.num}`;
      for (const legText of item.from ?? []) {
        const leg = Number(legText);
        const politicianId = args.politicianDbIdByLeg.get(leg);
        if (!politicianId) continue;
        const key = `${politicianId}:${interpellationId}`;
        if (seenLinks.has(key)) continue;
        seenLinks.add(key);
        linkRows.push({ id: `sejm:${args.term}:interpellation:${item.num}:mp:${leg}`, politicianId, interpellationId });
        countByPolitician.set(politicianId, (countByPolitician.get(politicianId) ?? 0) + 1);
      }
    }

    if (linkRows.length > 0) {
      await db.insert(politicianInterpellations).values(linkRows).onConflictDoNothing();
    }

    total += rows.length;
    offset += rows.length;
    // API może narzucać własny limit strony mniejszy niż żądany.
    // Kontynuujemy aż do pierwszej pustej odpowiedzi.
    if (total % 500 === 0) console.log(`   interpelacje: ${total}…`);
  }

  for (const politicianId of args.politicianDbIdByLeg.values()) {
    await db
      .update(parliamentaryActivity)
      .set({ interpellations: countByPolitician.get(politicianId) ?? 0, sourceUpdatedAt: new Date() })
      .where(eq(parliamentaryActivity.politicianId, politicianId));
  }

  return total;
}

export async function syncSejm(db: Db, options: SyncOptions = {}) {
  const term = options.term ?? Number(process.env.SEJM_TERM ?? 10);
  const cleanupDemo = options.cleanupDemo ?? true;
  const syncVotingStats = options.syncVotingStats ?? true;
  const syncActivity = options.syncActivity ?? true;
  const fullVotingHistory = options.fullVotingHistory ?? false;
  const recentProceedings = options.recentProceedings ?? Number(process.env.SEJM_RECENT_PROCEEDINGS ?? 4);
  const syncInterpellations = options.syncInterpellations ?? true;
  const startedAt = new Date();

  console.log(`\nTwój Parlament — synchronizacja Sejmu, kadencja ${term}`);
  console.log("Źródło: https://api.sejm.gov.pl\n");

  console.log("1/8 Pobieranie posłów, klubów i komisji…");
  const [mps, clubs, committees] = await Promise.all([
    listSejmMps(term),
    listSejmClubs(term),
    listSejmCommittees(term),
  ]);

  const activeMps = mps.filter((mp) => mp.active);
  console.log(`   ✓ rekordy posłów w API: ${mps.length}`);
  console.log(`   ✓ aktywni posłowie: ${activeMps.length}${activeMps.length === 460 ? "" : " (uwaga: API nie zwróciło dokładnie 460 aktywnych mandatów)"}`);
  console.log(`   ✓ kluby i koła: ${clubs.length}`);
  console.log(`   ✓ komisje: ${committees.length}`);

  console.log("2/8 Przygotowanie instytucji, klubów i okręgów…");
  let [sejm] = await db.select().from(institutions).where(eq(institutions.slug, "sejm")).limit(1);
  if (!sejm) {
    const [created] = await db
      .insert(institutions)
      .values({ id: nanoid(), slug: "sejm", name: "Sejm RP", kind: "sejm", active: true })
      .returning();
    sejm = created!;
  } else if (!sejm.active) {
    await db.update(institutions).set({ active: true }).where(eq(institutions.id, sejm.id));
  }

  const partyByClub = new Map<string, string>();
  for (const club of clubs) {
    const slug = slugify(club.id || club.name);
    const [existing] = await db.select().from(parties).where(eq(parties.slug, slug)).limit(1);
    if (existing) {
      await db
        .update(parties)
        .set({ name: club.name, shortName: club.id || club.name })
        .where(eq(parties.id, existing.id));
      partyByClub.set(club.id, existing.id);
    } else {
      const id = nanoid();
      await db.insert(parties).values({
        id,
        slug,
        name: club.name,
        shortName: club.id || club.name,
        // Neutralny kolor; barwy polityczne można później ustawić osobno i jawnie.
        color: "#64748B",
      });
      partyByClub.set(club.id, id);
    }
  }

  const existingDistricts = await db.select().from(districts).where(eq(districts.institutionId, sejm.id));
  const districtByNumber = new Map(existingDistricts.filter((d) => d.number !== null).map((d) => [d.number!, d]));
  const districtDefs = new Map<number, { name: string; voivodeship: string | null }>();
  for (const mp of mps) {
    if (!mp.districtNum || !mp.districtName) continue;
    districtDefs.set(mp.districtNum, { name: mp.districtName, voivodeship: mp.voivodeship ?? null });
  }

  for (const [number, def] of districtDefs) {
    const existing = districtByNumber.get(number);
    if (existing) {
      await db
        .update(districts)
        .set({ name: def.name, voivodeship: def.voivodeship })
        .where(eq(districts.id, existing.id));
      districtByNumber.set(number, { ...existing, name: def.name, voivodeship: def.voivodeship });
    } else {
      const [created] = await db
        .insert(districts)
        .values({ id: nanoid(), institutionId: sejm.id, number, name: def.name, voivodeship: def.voivodeship })
        .returning();
      districtByNumber.set(number, created!);
    }
  }
  console.log(`   ✓ okręgi: ${districtByNumber.size}`);

  if (cleanupDemo) {
    // Stary seed projektu oznaczał fikcyjnych polityków identyfikatorami
    // `sejm-1000`, `sejm-1001`, ... i zdjęciami z /images/portraits/.
    // Nowe rekordy z API mają format `sejm:10:123`, więc warunek nie dotknie
    // prawdziwych profili z kolejnych synchronizacji.
    const demoRows = await db
      .select({ id: politicians.id })
      .from(politicians)
      .where(and(like(politicians.externalId, "sejm-%"), like(politicians.photoUrl, "/images/portraits/%")));
    if (demoRows.length > 0) {
      await db.delete(politicians).where(inArray(politicians.id, demoRows.map((row) => row.id)));
      console.log(`   ✓ usunięto ${demoRows.length} starych profili demo`);
    }
  }

  console.log("3/8 Synchronizacja profili posłów…");
  // Jeżeli rekord z poprzedniej synchronizacji nie pojawi się już jako aktywny,
  // pozostanie w bazie historycznie, ale nie będzie widoczny na bieżącej liście.
  await db
    .update(politicians)
    .set({ active: false, updatedAt: new Date() })
    .where(like(politicians.externalId, `sejm:${term}:%`));

  const existingPoliticians = await db.select().from(politicians);
  const byExternalId = new Map(existingPoliticians.filter((p) => p.externalId).map((p) => [p.externalId!, p]));
  const usedSlugs = new Set(existingPoliticians.map((p) => p.slug));
  const politicianDbIdByLeg = new Map<number, string>();

  for (const [index, mp] of mps.entries()) {
    const externalId = sourceExternalId(term, mp.id);
    const existing = byExternalId.get(externalId);
    const baseSlug = slugify(mp.firstLastName || `${mp.firstName}-${mp.lastName}`);
    let slug = existing?.slug ?? baseSlug;
    if (!existing && usedSlugs.has(slug)) slug = `${baseSlug}-${mp.id}`;
    usedSlugs.add(slug);

    const partyId = mp.club ? partyByClub.get(mp.club) ?? null : null;
    const districtId = mp.districtNum ? districtByNumber.get(mp.districtNum)?.id ?? null : null;
    const values = {
      externalId,
      slug,
      firstName: mp.firstName,
      secondName: mp.secondName ?? null,
      lastName: mp.lastName,
      fullName: mp.firstLastName || `${mp.firstName} ${mp.lastName}`,
      active: Boolean(mp.active),
      photoUrl: getSejmMpPhotoUrl(term, mp.id),
      photoMiniUrl: getSejmMpPhotoUrl(term, mp.id, true),
      emailPublic: mp.email || null,
      birthDate: mp.birthDate ?? null,
      birthLocation: mp.birthLocation ?? null,
      profession: mp.profession ?? null,
      educationLevel: mp.educationLevel ?? null,
      numberOfVotes: mp.numberOfVotes ?? null,
      partyId,
      districtId,
      institutionId: sejm.id,
      updatedAt: new Date(),
    };

    if (existing) {
      await db.update(politicians).set(values).where(eq(politicians.id, existing.id));
      politicianDbIdByLeg.set(mp.id, existing.id);
    } else {
      const id = nanoid();
      await db.insert(politicians).values({ id, ...values });
      politicianDbIdByLeg.set(mp.id, id);
    }

    if ((index + 1) % 50 === 0 || index === mps.length - 1) {
      console.log(`   ${index + 1}/${mps.length}`);
    }
  }

  console.log("4/8 Aktualizacja mandatów i komisji…");
  const existingRoles = await db
    .select()
    .from(politicianRoles)
    .where(eq(politicianRoles.institutionId, sejm.id));
  const roleByPolitician = new Map(existingRoles.map((role) => [role.politicianId, role]));

  for (const mp of mps) {
    const politicianId = politicianDbIdByLeg.get(mp.id);
    if (!politicianId) continue;
    const role = roleByPolitician.get(politicianId);
    const title = `Poseł na Sejm RP — ${term}. kadencja`;
    if (role) {
      await db
        .update(politicianRoles)
        .set({ title, isCurrent: Boolean(mp.active), endDate: mp.active ? null : role.endDate })
        .where(eq(politicianRoles.id, role.id));
    } else {
      await db.insert(politicianRoles).values({
        id: nanoid(),
        politicianId,
        institutionId: sejm.id,
        title,
        isCurrent: Boolean(mp.active),
      });
    }
  }

  const committeesByMp = buildCommitteesByMp(committees);
  console.log("   ✓ mandaty zaktualizowane");

  console.log(`5/8 Statystyki głosowań${syncVotingStats ? " (to może potrwać chwilę)…" : " — pominięte"}`);
  let statsOk = 0;
  let statsFailed = 0;

  await mapLimit(activeMps, 8, async (mp, index) => {
    const politicianId = politicianDbIdByLeg.get(mp.id);
    if (!politicianId) return;

    let attendancePct: number | null = null;
    let total: number | null = null;
    let voted: number | null = null;
    let missed: number | null = null;

    if (syncVotingStats) {
      try {
        const statRows = await getSejmVotingStats(term, mp.id);
        const stats = aggregateVotingStats(statRows);
        attendancePct = stats.attendancePct;
        total = stats.total;
        voted = stats.voted;
        missed = stats.missed;
        statsOk += 1;
      } catch (error) {
        statsFailed += 1;
        console.warn(`   ! statystyki: ${mp.firstLastName} (${mp.id}) — ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    await db
      .insert(parliamentaryActivity)
      .values({
        id: nanoid(),
        politicianId,
        period: `Sejm ${term}. kadencji`,
        votingAttendancePct: attendancePct !== null ? String(attendancePct) : null,
        votingsTotal: total,
        votingsVoted: voted,
        votingsMissed: missed,
        committees: committeesByMp.get(mp.id) ?? [],
        sourceName: "API Sejmu RP",
        sourceUrl: getSejmMpSourceUrl(term, mp.id),
        sourceUpdatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: parliamentaryActivity.politicianId,
        set: {
          period: `Sejm ${term}. kadencji`,
          votingAttendancePct: attendancePct !== null ? String(attendancePct) : null,
          votingsTotal: total,
          votingsVoted: voted,
          votingsMissed: missed,
          committees: committeesByMp.get(mp.id) ?? [],
          sourceName: "API Sejmu RP",
          sourceUrl: getSejmMpSourceUrl(term, mp.id),
          sourceUpdatedAt: new Date(),
        },
      });

    if ((index + 1) % 50 === 0 || index === activeMps.length - 1) {
      console.log(`   ${index + 1}/${activeMps.length}`);
    }
  });

  let votingSync = { proceedings: 0, votingCount: 0, voteCount: 0, failed: 0 };
  let interpellationCount = 0;

  if (syncActivity) {
    console.log(`6/8 Głosowania posłów (${fullVotingHistory ? "pełna kadencja" : `ostatnie ${recentProceedings} posiedzenia`})…`);
    votingSync = await syncVotingHistory(db, {
      term,
      institutionId: sejm.id,
      politicianDbIdByLeg,
      fullHistory: fullVotingHistory,
      recentProceedings,
    });

    if (syncInterpellations) {
      console.log("7/8 Interpelacje poselskie…");
      interpellationCount = await syncAllInterpellations(db, { term, institutionId: sejm.id, politicianDbIdByLeg });
      console.log(`   ✓ interpelacje: ${interpellationCount}`);
    } else {
      console.log("7/8 Interpelacje — pominięte");
    }
  } else {
    console.log("6/8 Głosowania — pominięte");
    console.log("7/8 Interpelacje — pominięte");
  }

  console.log("8/8 Gotowe.");
  console.log(`   ✓ aktywnych profili do wyświetlenia: ${activeMps.length}`);
  console.log(`   ✓ komisje przypisane do ${committeesByMp.size} posłów`);
  if (syncVotingStats) console.log(`   ✓ statystyki głosowań: ${statsOk} OK, ${statsFailed} błędów`);
  if (syncActivity) {
    console.log(`   ✓ zsynchronizowane głosowania: ${votingSync.votingCount} (${votingSync.voteCount} głosów posłów)`);
    if (votingSync.failed) console.log(`   ! błędy głosowań: ${votingSync.failed}`);
  }
  console.log(`   ✓ czas: ${Math.round((Date.now() - startedAt.getTime()) / 1000)} s\n`);

  return {
    term,
    totalInApi: mps.length,
    active: activeMps.length,
    clubs: clubs.length,
    districts: districtByNumber.size,
    committees: committees.length,
    statsOk,
    statsFailed,
    votingSync,
    interpellationCount,
  };
}
