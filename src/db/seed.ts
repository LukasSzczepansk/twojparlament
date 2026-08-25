import "dotenv/config";
import { nanoid } from "nanoid";
import { db, pool } from "@/db";
import {
  answerRevisions,
  answers,
  dataSources,
  districts,
  follows,
  institutions,
  parliamentaryActivity,
  parties,
  politicianAccounts,
  politicianAnswerTokens,
  politicianRoles,
  politicians,
  questionDeliveries,
  questionTopics,
  questions,
  users,
  votes,
  votings,
} from "@/db/schema";
import { QUESTION_TOPICS } from "@/lib/constants";

const PORTRAITS = Array.from({ length: 8 }, (_, i) => `/images/portraits/p${i + 1}.jpg`);
const photoFor = (i: number) => PORTRAITS[i % PORTRAITS.length];

function daysAgoDate(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function main() {
  console.log("Czyszczenie istniejących danych…");
  await db.delete(politicianAnswerTokens);
  await db.delete(questionDeliveries);
  await db.delete(answerRevisions);
  await db.delete(votes);
  await db.delete(votings);
  await db.delete(parliamentaryActivity);
  await db.delete(follows);
  await db.delete(answers);
  await db.delete(questions);
  await db.delete(questionTopics);
  await db.delete(politicianAccounts);
  await db.delete(politicianRoles);
  await db.delete(dataSources);
  await db.delete(politicians);
  await db.delete(districts);
  await db.delete(parties);
  await db.delete(institutions);
  await db.delete(users);

  console.log("Instytucje…");
  const institutionRows = [
    { id: nanoid(), slug: "sejm", name: "Sejm RP", kind: "sejm" as const, active: true },
    { id: nanoid(), slug: "senat", name: "Senat RP", kind: "senat" as const, active: false },
    { id: nanoid(), slug: "parlament-europejski", name: "Parlament Europejski", kind: "parlament_europejski" as const, active: false },
    { id: nanoid(), slug: "rzad", name: "Rada Ministrów", kind: "rzad" as const, active: false },
    { id: nanoid(), slug: "samorzad", name: "Samorząd", kind: "samorzad" as const, active: false },
  ];
  await db.insert(institutions).values(institutionRows);
  const sejmId = institutionRows[0]!.id;

  console.log("Partie…");
  const partyDefs = [
    { slug: "postep-obywatelski", name: "Postęp Obywatelski", shortName: "PO-b", color: "#2563eb" },
    { slug: "wspolnota-narodowa", name: "Wspólnota Narodowa", shortName: "WN", color: "#b45309" },
    { slug: "nowa-lewica-spoleczna", name: "Nowa Lewica Społeczna", shortName: "NLS", color: "#be123c" },
    { slug: "ruch-ludowy", name: "Ruch Ludowy", shortName: "RL", color: "#15803d" },
    { slug: "koalicja-srodka", name: "Koalicja Środka", shortName: "KŚ", color: "#7c3aed" },
    { slug: "niezalezni", name: "Posłowie niezależni", shortName: "NZ", color: "#475569" },
  ];
  const partyRows = partyDefs.map((p) => ({ id: nanoid(), ...p }));
  await db.insert(parties).values(partyRows);

  console.log("Okręgi wyborcze…");
  const districtDefs = [
    { number: 1, name: "Legnica", voivodeship: "dolnośląskie" },
    { number: 2, name: "Wałbrzych", voivodeship: "dolnośląskie" },
    { number: 4, name: "Bydgoszcz", voivodeship: "kujawsko-pomorskie" },
    { number: 7, name: "Lublin", voivodeship: "lubelskie" },
    { number: 10, name: "Łódź", voivodeship: "łódzkie" },
    { number: 13, name: "Kraków", voivodeship: "małopolskie" },
    { number: 17, name: "Radom", voivodeship: "mazowieckie" },
    { number: 19, name: "Warszawa", voivodeship: "mazowieckie" },
    { number: 21, name: "Opole", voivodeship: "opolskie" },
    { number: 23, name: "Rzeszów", voivodeship: "podkarpackie" },
    { number: 25, name: "Białystok", voivodeship: "podlaskie" },
    { number: 26, name: "Gdańsk", voivodeship: "pomorskie" },
    { number: 31, name: "Katowice", voivodeship: "śląskie" },
    { number: 33, name: "Kielce", voivodeship: "świętokrzyskie" },
    { number: 35, name: "Olsztyn", voivodeship: "warmińsko-mazurskie" },
    { number: 39, name: "Poznań", voivodeship: "wielkopolskie" },
    { number: 41, name: "Szczecin", voivodeship: "zachodniopomorskie" },
  ];
  const districtRows = districtDefs.map((d) => ({ id: nanoid(), institutionId: sejmId, ...d }));
  await db.insert(districts).values(districtRows);

  console.log("Tematy pytań…");
  const topicRows = QUESTION_TOPICS.map((t) => ({ id: nanoid(), slug: t.slug, name: t.name }));
  await db.insert(questionTopics).values(topicRows);

  console.log("Politycy…");
  const politicianDefs = [
    { first: "Jan", last: "Kowalski", party: 0, district: 9, verified: true, bio: "Poseł na Sejm RP IX kadencji. Wcześniej radny sejmiku podkarpackiego." },
    { first: "Anna", last: "Nowak", party: 0, district: 5, verified: true, bio: "Posłanka zajmująca się polityką mieszkaniową i miejską." },
    { first: "Marek", last: "Wiśniewski", party: 1, district: 11, verified: true, bio: "Poseł zajmujący się sprawami rolnictwa i wsi." },
    { first: "Katarzyna", last: "Zielińska", party: 2, district: 7, verified: false, bio: "Posłanka, wcześniej działaczka samorządowa." },
    { first: "Piotr", last: "Malinowski", party: 3, district: 15, verified: true, bio: "Poseł zajmujący się polityką energetyczną." },
    { first: "Tomasz", last: "Lewandowski", party: 1, district: 11, verified: false, bio: "Poseł związany z regionem dolnośląskim." },
    { first: "Magdalena", last: "Wójcik", party: 4, district: 2, verified: true, bio: "Posłanka zajmująca się edukacją i sprawami rodziny." },
    { first: "Krzysztof", last: "Kamiński", party: 2, district: 12, verified: false, bio: "Poseł zajmujący się polityką zdrowotną." },
    { first: "Agnieszka", last: "Kowalczyk", party: 0, district: 8, verified: true, bio: "Posłanka zajmująca się cyfryzacją i gospodarką." },
    { first: "Paweł", last: "Kaczmarek", party: 5, district: 3, verified: false, bio: "Poseł niezrzeszony, wcześniej przedsiębiorca." },
    { first: "Ewa", last: "Piotrowska", party: 3, district: 6, verified: true, bio: "Posłanka zajmująca się transportem publicznym." },
    { first: "Michał", last: "Grabowski", party: 4, district: 13, verified: false, bio: "Poseł zajmujący się bezpieczeństwem publicznym." },
    { first: "Joanna", last: "Pawlak", party: 1, district: 16, verified: true, bio: "Posłanka zajmująca się środowiskiem i klimatem." },
    { first: "Rafał", last: "Michalski", party: 2, district: 0, verified: false, bio: "Poseł związany z regionem dolnośląskim." },
    { first: "Dorota", last: "Adamska", party: 0, district: 4, verified: true, bio: "Posłanka zajmująca się polityką zagraniczną." },
    { first: "Grzegorz", last: "Dudek", party: 5, district: 10, verified: false, bio: "Poseł niezrzeszony." },
    { first: "Natalia", last: "Zawadzka", party: 4, district: 14, verified: true, bio: "Posłanka zajmująca się podatkami i finansami." },
    { first: "Adam", last: "Sikora", party: 3, district: 1, verified: false, bio: "Poseł zajmujący się sprawami lokalnymi." },
  ];

  const politicianRows = politicianDefs.map((p, i) => {
    const fullName = `${p.first} ${p.last}`;
    return {
      id: nanoid(),
      externalId: `sejm-${1000 + i}`,
      slug: `${p.first.toLowerCase()}-${p.last.toLowerCase()}`.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
      firstName: p.first,
      lastName: p.last,
      fullName,
      photoUrl: photoFor(i),
      emailPublic: `${p.first.toLowerCase()}.${p.last.toLowerCase()}@sejm.gov.pl`,
      bio: p.bio,
      partyId: partyRows[p.party]!.id,
      districtId: districtRows[p.district]!.id,
      institutionId: sejmId,
      verified: p.verified,
      verifiedAt: p.verified ? daysAgoDate(120) : null,
    };
  });
  await db.insert(politicians).values(politicianRows);

  console.log("Mandaty…");
  await db.insert(politicianRoles).values(
    politicianRows.map((p) => ({
      id: nanoid(),
      politicianId: p.id,
      institutionId: sejmId,
      title: "Poseł na Sejm RP",
      startDate: "2023-11-13",
      isCurrent: true,
    })),
  );

  console.log("Źródła danych…");
  await db.insert(dataSources).values(
    politicianRows.map((p) => ({
      id: nanoid(),
      entityType: "politician",
      entityId: p.id,
      sourceName: "Sejm RP — oficjalna strona posła",
      sourceUrl: "https://www.sejm.gov.pl/",
      sourceUpdatedAt: daysAgoDate(3),
    })),
  );

  console.log("Aktywność parlamentarna…");
  await db.insert(parliamentaryActivity).values(
    politicianRows.map((p, i) => ({
      id: nanoid(),
      politicianId: p.id,
      period: "X kadencja",
      votingAttendancePct: (80 + ((i * 7) % 19)).toFixed(1),
      interpellations: 20 + ((i * 13) % 130),
      inquiries: (i * 3) % 12,
      speeches: 10 + ((i * 11) % 90),
      committees: [
        ["Komisja Finansów Publicznych", "Komisja Gospodarki"],
        ["Komisja Zdrowia"],
        ["Komisja Infrastruktury", "Komisja Ochrony Środowiska"],
        ["Komisja Edukacji, Nauki i Młodzieży"],
      ][i % 4],
      sourceName: "Sejm RP — statystyki poselskie",
      sourceUrl: "https://www.sejm.gov.pl/",
      sourceUpdatedAt: daysAgoDate(3),
    })),
  );

  console.log("Głosowania…");
  const votingDefs = [
    { title: "Ustawa o zmianie ustawy o podatku dochodowym od osób fizycznych", days: 12 },
    { title: "Ustawa o wsparciu budownictwa mieszkaniowego", days: 20 },
    { title: "Ustawa o zmianie ustawy — Prawo energetyczne", days: 35 },
    { title: "Ustawa o zmianie ustawy o systemie oświaty", days: 50 },
    { title: "Ustawa o zmianie ustawy o transporcie zbiorowym", days: 65 },
  ];
  const votingRows = votingDefs.map((v) => ({
    id: nanoid(),
    institutionId: sejmId,
    title: v.title,
    description: null,
    date: daysAgoDate(v.days).toISOString().slice(0, 10),
    sourceName: "Sejm RP — głosowania",
    sourceUrl: "https://www.sejm.gov.pl/",
  }));
  await db.insert(votings).values(votingRows);

  const choices = ["za", "przeciw", "wstrzymal", "nieobecny"] as const;
  const voteRows: { id: string; votingId: string; politicianId: string; choice: (typeof choices)[number] }[] = [];
  for (const voting of votingRows) {
    politicianRows.forEach((p, i) => {
      voteRows.push({
        id: nanoid(),
        votingId: voting.id,
        politicianId: p.id,
        choice: choices[(i + voting.title.length) % choices.length]!,
      });
    });
  }
  await db.insert(votes).values(voteRows);

  console.log("Użytkownicy…");
  const citizenDefs = [
    { name: "Marek", city: "Kraków" },
    { name: "Tomasz", city: "Wrocław" },
    { name: "Katarzyna", city: "Łódź" },
    { name: "Anna", city: "Rzeszów" },
    { name: "Łukasz", city: "Poznań" },
    { name: "Ola", city: "Gdańsk" },
    { name: "Michał", city: "Warszawa" },
    { name: "Ewelina", city: "Szczecin" },
  ];
  const citizenRows = citizenDefs.map((c, i) => ({
    id: nanoid(),
    email: `citizen${i + 1}@example.com`,
    name: c.name,
    city: c.city,
    role: "citizen" as const,
  }));

  const moderatorUser = { id: nanoid(), email: "moderator@twojparlament.pl", name: "Moderator", city: null, role: "moderator" as const };
  const politicianUser = {
    id: nanoid(),
    email: politicianRows[0]!.emailPublic!,
    name: politicianRows[0]!.fullName,
    city: null,
    role: "politician" as const,
  };

  await db.insert(users).values([...citizenRows, moderatorUser, politicianUser]);
  await db.insert(politicianAccounts).values({
    id: nanoid(),
    politicianId: politicianRows[0]!.id,
    userId: politicianUser.id,
    verificationEmail: politicianRows[0]!.emailPublic,
    verifiedAt: daysAgoDate(120),
  });

  console.log("Pytania i odpowiedzi…");
  const topicIds = topicRows.map((t) => t.id);
  const answeredTexts = [
    "Tak, popieram ten projekt, ponieważ uważam, że proponowane zmiany przyczynią się do poprawy sytuacji mieszkańców mojego okręgu.",
    "Dziękuję za pytanie. Obecnie analizuję ten temat wspólnie z komisją i planuję zabrać głos podczas najbliższego posiedzenia.",
    "Nie popieram tego rozwiązania w obecnym kształcie — uważam, że wymaga ono dodatkowych konsultacji społecznych.",
    "Popieram kierunek zmian, choć zgłosiłem poprawki dotyczące szczegółowych zapisów ustawy.",
  ];

  let questionCounter = 0;
  for (let pi = 0; pi < politicianRows.length; pi++) {
    const politician = politicianRows[pi]!;
    const questionCount = 4 + (pi % 6); // 4-9 pytań na polityka
    for (let qi = 0; qi < questionCount; qi++) {
      questionCounter++;
      const author = citizenRows[(pi + qi) % citizenRows.length]!;
      const topicId = topicIds[(pi + qi) % topicIds.length]!;
      const submittedDaysAgo = 3 + ((pi * 5 + qi * 3) % 40);
      const submittedAt = daysAgoDate(submittedDaysAgo);
      const displayMode = qi % 3 === 0 ? "full_name" : qi % 3 === 1 ? "first_name_initial" : "anonymous";
      const publicName =
        displayMode === "anonymous" ? "Obywatel" : displayMode === "full_name" ? `${author.name} • ${author.city}` : `${author.name} • ${author.city}`;

      // Rozkład statusów: część odpowiedziana, część oczekuje, kilka w moderacji.
      const roll = (pi + qi) % 10;
      let status: "answered" | "sent_to_politician" | "submitted" | "under_review" = "sent_to_politician";
      if (roll < 6) status = "answered";
      else if (roll < 9) status = "sent_to_politician";
      else status = qi % 2 === 0 ? "submitted" : "under_review";

      const questionId = nanoid();
      await db.insert(questions).values({
        id: questionId,
        authorId: author.id,
        politicianId: politician.id,
        topicId,
        content: QUESTION_BANK[questionCounter % QUESTION_BANK.length]!,
        status,
        publicAuthorName: publicName,
        authorCity: author.city,
        displayMode,
        submittedAt,
        approvedAt: status === "answered" || status === "sent_to_politician" ? submittedAt : null,
        sentAt: status === "answered" || status === "sent_to_politician" ? submittedAt : null,
        answeredAt: status === "answered" ? daysAgoDate(Math.max(submittedDaysAgo - (2 + (qi % 5)), 0)) : null,
      });

      if (status === "answered") {
        await db.insert(answers).values({
          id: nanoid(),
          questionId,
          politicianId: politician.id,
          content: answeredTexts[(pi + qi) % answeredTexts.length]!,
          publishedAt: daysAgoDate(Math.max(submittedDaysAgo - (2 + (qi % 5)), 0)),
        });
      }
    }
  }

  console.log("Obserwowanie…");
  await db.insert(follows).values(
    citizenRows.slice(0, 4).map((c, i) => ({
      id: nanoid(),
      userId: c.id,
      politicianId: politicianRows[i % politicianRows.length]!.id,
    })),
  );

  console.log("Gotowe ✅");
}

const QUESTION_BANK = [
  "Czy popiera Pan/Pani projekt ustawy dotyczący obniżenia podatku dla małych przedsiębiorstw?",
  "Jakie jest Pana/Pani stanowisko w sprawie inwestycji w energetykę odnawialną w naszym regionie?",
  "Czy planuje Pan/Pani wsparcie dla programów budowy mieszkań na wynajem dla młodych rodzin?",
  "Czy zamierza Pan/Pani zgłosić interpelację w sprawie stanu dróg lokalnych w okręgu?",
  "Jakie działania podejmuje Pan/Pani na rzecz skrócenia kolejek do specjalistów w naszym regionie?",
  "Czy popiera Pan/Pani zwiększenie nakładów na szkolnictwo zawodowe?",
  "Jakie jest Pana/Pani zdanie na temat rozbudowy sieci kolejowej w województwie?",
  "Czy planuje Pan/Pani działania na rzecz poprawy jakości powietrza w miastach okręgu?",
  "Czy popiera Pan/Pani zmiany w przepisach dotyczących pracy zdalnej?",
  "Jakie jest Pana/Pani stanowisko w sprawie wsparcia dla lokalnych przedsiębiorców dotkniętych podwyżkami cen energii?",
  "Czy zamierza Pan/Pani poprzeć zwiększenie funduszy na opiekę senioralną?",
  "Jakie działania podejmuje Pan/Pani w zakresie bezpieczeństwa pieszych i rowerzystów?",
];

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
