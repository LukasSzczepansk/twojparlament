// Schemat bazy danych TwojParlament.pl
//
// Model zaprojektowany tak, aby nie zakładać wyłącznie posłów na Sejm RP.
// `institutions` + `politician_roles` (mandaty) pozwalają w przyszłości dodać
// Senat, Parlament Europejski, rząd, samorząd i kandydatów wyborczych bez
// zmiany fundamentów bazy danych.

import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  boolean,
  integer,
  numeric,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

const id = () => text("id").primaryKey();
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

// ---------------------------------------------------------------------------
// Użytkownicy i sesje
// ---------------------------------------------------------------------------

export const userRoleEnum = pgEnum("user_role", ["citizen", "politician", "moderator", "admin"]);
export const authorDisplayModeEnum = pgEnum("author_display_mode", [
  "full_name",
  "first_name_initial",
  "anonymous",
]);

export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull(),
  name: text("name"),
  city: text("city"),
  role: userRoleEnum("role").notNull().default("citizen"),
  defaultDisplayMode: authorDisplayModeEnum("default_display_mode").notNull().default("first_name_initial"),
  createdAt: timestamps.createdAt,
}, (t) => [uniqueIndex("users_email_idx").on(t.email)]);

export const sessions = pgTable("sessions", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamps.createdAt,
});

// ---------------------------------------------------------------------------
// Instytucje, partie, okręgi
// ---------------------------------------------------------------------------

export const institutionKindEnum = pgEnum("institution_kind", [
  "sejm",
  "senat",
  "parlament_europejski",
  "rzad",
  "samorzad",
]);

export const institutions = pgTable("institutions", {
  id: id(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  kind: institutionKindEnum("kind").notNull(),
  active: boolean("active").notNull().default(true),
}, (t) => [uniqueIndex("institutions_slug_idx").on(t.slug)]);

export const parties = pgTable("parties", {
  id: id(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  color: text("color").notNull().default("#334155"),
}, (t) => [uniqueIndex("parties_slug_idx").on(t.slug)]);

export const districts = pgTable("districts", {
  id: id(),
  institutionId: text("institution_id").notNull().references(() => institutions.id),
  number: integer("number"),
  name: text("name").notNull(),
  voivodeship: text("voivodeship"),
}, (t) => [index("districts_institution_idx").on(t.institutionId)]);

// ---------------------------------------------------------------------------
// Politycy (Person) i ich mandaty (Role)
// ---------------------------------------------------------------------------

export const politicians = pgTable("politicians", {
  id: id(),
  // Identyfikator rekordu w źródle zewnętrznym, np. sejm:10:1.
  // Jest unikalny, dzięki czemu kolejne synchronizacje aktualizują profil
  // zamiast tworzyć jego duplikat.
  externalId: text("external_id"),
  slug: text("slug").notNull(),
  firstName: text("first_name").notNull(),
  secondName: text("second_name"),
  lastName: text("last_name").notNull(),
  fullName: text("full_name").notNull(),
  active: boolean("active").notNull().default(true),
  photoUrl: text("photo_url"),
  photoMiniUrl: text("photo_mini_url"),
  emailPublic: text("email_public"),
  birthDate: text("birth_date"),
  birthLocation: text("birth_location"),
  profession: text("profession"),
  educationLevel: text("education_level"),
  numberOfVotes: integer("number_of_votes"),
  bio: text("bio"),
  partyId: text("party_id").references(() => parties.id),
  districtId: text("district_id").references(() => districts.id),
  institutionId: text("institution_id").references(() => institutions.id),
  verified: boolean("verified").notNull().default(false),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamps.createdAt,
  updatedAt: timestamps.updatedAt,
}, (t) => [
  uniqueIndex("politicians_slug_idx").on(t.slug),
  uniqueIndex("politicians_external_id_idx").on(t.externalId),
  index("politicians_active_idx").on(t.active),
  index("politicians_party_idx").on(t.partyId),
  index("politicians_district_idx").on(t.districtId),
]);

// Jeden polityk może pełnić wiele funkcji w czasie (poseł -> minister -> europoseł).
export const politicianRoles = pgTable("politician_roles", {
  id: id(),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  institutionId: text("institution_id").notNull().references(() => institutions.id),
  title: text("title").notNull(),
  startDate: text("start_date"),
  endDate: text("end_date"),
  isCurrent: boolean("is_current").notNull().default(true),
}, (t) => [index("politician_roles_politician_idx").on(t.politicianId)]);

// Powiązanie konta użytkownika z profilem polityka po weryfikacji.
export const politicianAccounts = pgTable("politician_accounts", {
  id: id(),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  verificationEmail: text("verification_email"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamps.createdAt,
}, (t) => [uniqueIndex("politician_accounts_politician_idx").on(t.politicianId)]);

// ---------------------------------------------------------------------------
// Pytania i odpowiedzi
// ---------------------------------------------------------------------------

export const questionTopics = pgTable("question_topics", {
  id: id(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
}, (t) => [uniqueIndex("question_topics_slug_idx").on(t.slug)]);

export const questionStatusEnum = pgEnum("question_status", [
  "draft",
  "submitted",
  "under_review",
  "approved",
  "sent_to_politician",
  "answered",
  "rejected",
  "archived",
]);

export const questions = pgTable("questions", {
  id: id(),
  authorId: text("author_id").notNull().references(() => users.id),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  topicId: text("topic_id").references(() => questionTopics.id),
  content: text("content").notNull(),
  status: questionStatusEnum("status").notNull().default("submitted"),
  publicAuthorName: text("public_author_name").notNull(),
  authorCity: text("author_city"),
  displayMode: authorDisplayModeEnum("display_mode").notNull().default("first_name_initial"),
  rejectionReason: text("rejection_reason"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  answeredAt: timestamp("answered_at", { withTimezone: true }),
  createdAt: timestamps.createdAt,
  updatedAt: timestamps.updatedAt,
}, (t) => [
  index("questions_politician_idx").on(t.politicianId),
  index("questions_status_idx").on(t.status),
  index("questions_author_idx").on(t.authorId),
]);

// Niezalogowany użytkownik nie tworzy od razu publicznego pytania.
// Najpierw zapisujemy krótkotrwałe zgłoszenie i wysyłamy jednorazowy link na e-mail.
// Dopiero kliknięcie linku tworzy właściwe pytanie ze statusem `submitted`.
export const pendingQuestionSubmissions = pgTable("pending_question_submissions", {
  id: id(),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  topicSlug: text("topic_slug").notNull(),
  content: text("content").notNull(),
  displayMode: authorDisplayModeEnum("display_mode").notNull().default("first_name_initial"),
  authorName: text("author_name").notNull(),
  authorCity: text("author_city"),
  email: text("email").notNull(),
  tokenHash: text("token_hash").notNull(),
  requestIpHash: text("request_ip_hash"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamps.createdAt,
}, (t) => [
  uniqueIndex("pending_question_submissions_token_idx").on(t.tokenHash),
  index("pending_question_submissions_email_idx").on(t.email),
  index("pending_question_submissions_ip_idx").on(t.requestIpHash),
  index("pending_question_submissions_created_idx").on(t.createdAt),
]);


export const questionDeliveryStatusEnum = pgEnum("question_delivery_status", ["sent", "failed"]);

// Każda wysyłka do polityka jest akcją ręczną moderatora/admina.
// Samo zatwierdzenie pytania NIE wysyła wiadomości.
export const questionDeliveries = pgTable("question_deliveries", {
  id: id(),
  questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  recipientEmail: text("recipient_email").notNull(),
  status: questionDeliveryStatusEnum("status").notNull(),
  providerMessageId: text("provider_message_id"),
  errorMessage: text("error_message"),
  sentByModeratorId: text("sent_by_moderator_id").references(() => users.id),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamps.createdAt,
}, (t) => [
  index("question_deliveries_question_idx").on(t.questionId),
  index("question_deliveries_status_idx").on(t.status),
]);

// Jednorazowy bezpieczny link odpowiedzi wysyłany wyłącznie po ręcznym kliknięciu
// "Wyślij e-mail do posła" w panelu moderacji. W bazie przechowujemy tylko hash tokenu.
export const politicianAnswerTokens = pgTable("politician_answer_tokens", {
  id: id(),
  questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamps.createdAt,
}, (t) => [
  uniqueIndex("politician_answer_tokens_hash_idx").on(t.tokenHash),
  index("politician_answer_tokens_question_idx").on(t.questionId),
]);

export const answers = pgTable("answers", {
  id: id(),
  questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  editedAt: timestamp("edited_at", { withTimezone: true }),
  createdAt: timestamps.createdAt,
}, (t) => [uniqueIndex("answers_question_idx").on(t.questionId)]);

// Historia korekt odpowiedzi — publikowana odpowiedź nie znika, tylko zyskuje wpis historii.
export const answerRevisions = pgTable("answer_revisions", {
  id: id(),
  answerId: text("answer_id").notNull().references(() => answers.id, { onDelete: "cascade" }),
  previousContent: text("previous_content").notNull(),
  editedAt: timestamp("edited_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Obserwowanie, moderacja, powiadomienia
// ---------------------------------------------------------------------------

export const follows = pgTable("follows", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  createdAt: timestamps.createdAt,
}, (t) => [uniqueIndex("follows_user_politician_idx").on(t.userId, t.politicianId)]);

export const moderationActionEnum = pgEnum("moderation_action", ["approved", "rejected", "edited"]);

export const moderationActions = pgTable("moderation_actions", {
  id: id(),
  questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  moderatorId: text("moderator_id").references(() => users.id),
  action: moderationActionEnum("action").notNull(),
  note: text("note"),
  createdAt: timestamps.createdAt,
}, (t) => [index("moderation_actions_question_idx").on(t.questionId)]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "question_answered",
  "new_question_for_followed",
  "politician_activity",
]);

export const notifications = pgTable("notifications", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: notificationTypeEnum("type").notNull(),
  payload: jsonb("payload").notNull().default({}),
  read: boolean("read").notNull().default(false),
  createdAt: timestamps.createdAt,
}, (t) => [index("notifications_user_idx").on(t.userId)]);

// ---------------------------------------------------------------------------
// Głosowania i aktywność parlamentarna
// ---------------------------------------------------------------------------

export const votings = pgTable("votings", {
  id: id(),
  institutionId: text("institution_id").notNull().references(() => institutions.id),
  term: integer("term"),
  sitting: integer("sitting"),
  sittingDay: integer("sitting_day"),
  votingNumber: integer("voting_number"),
  title: text("title").notNull(),
  topic: text("topic"),
  description: text("description"),
  kind: text("kind"),
  date: text("date").notNull(),
  yes: integer("yes"),
  no: integer("no"),
  abstain: integer("abstain"),
  notParticipating: integer("not_participating"),
  totalVoted: integer("total_voted"),
  majorityType: text("majority_type"),
  majorityVotes: integer("majority_votes"),
  sourceName: text("source_name"),
  sourceUrl: text("source_url"),
}, (t) => [
  index("votings_institution_idx").on(t.institutionId),
  index("votings_date_idx").on(t.date),
  uniqueIndex("votings_term_sitting_number_idx").on(t.term, t.sitting, t.votingNumber),
]);

export const voteChoiceEnum = pgEnum("vote_choice", [
  "za",
  "przeciw",
  "wstrzymal",
  "nieobecny",
  "obecny",
  "glos_wazny",
  "przeciw_wszystkim",
]);

export const votes = pgTable("votes", {
  id: id(),
  votingId: text("voting_id").notNull().references(() => votings.id, { onDelete: "cascade" }),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  // Klub/koło zwrócone przez API w momencie głosowania — nie bieżąca afiliacja profilu.
  club: text("club"),
  choice: voteChoiceEnum("choice").notNull(),
}, (t) => [
  index("votes_politician_idx").on(t.politicianId),
  uniqueIndex("votes_voting_politician_idx").on(t.votingId, t.politicianId),
]);

export const parliamentaryActivity = pgTable("parliamentary_activity", {
  id: id(),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  period: text("period").notNull(),
  votingAttendancePct: numeric("voting_attendance_pct", { precision: 5, scale: 1 }),
  votingsTotal: integer("votings_total"),
  votingsVoted: integer("votings_voted"),
  votingsMissed: integer("votings_missed"),
  interpellations: integer("interpellations").notNull().default(0),
  inquiries: integer("inquiries").notNull().default(0),
  speeches: integer("speeches").notNull().default(0),
  // Dla danych z Sejmu przechowujemy obiekty:
  // { code, name, function, type }.
  committees: jsonb("committees").notNull().default([]),
  sourceName: text("source_name"),
  sourceUrl: text("source_url"),
  sourceUpdatedAt: timestamp("source_updated_at", { withTimezone: true }),
}, (t) => [uniqueIndex("parliamentary_activity_politician_idx").on(t.politicianId)]);


// ---------------------------------------------------------------------------
// Interpelacje poselskie
// ---------------------------------------------------------------------------

export const interpellations = pgTable("interpellations", {
  id: id(),
  institutionId: text("institution_id").notNull().references(() => institutions.id),
  term: integer("term").notNull(),
  num: integer("num").notNull(),
  title: text("title").notNull(),
  receiptDate: text("receipt_date"),
  sentDate: text("sent_date"),
  recipients: jsonb("recipients").notNull().default([]),
  replyCount: integer("reply_count").notNull().default(0),
  lastModified: text("last_modified"),
  sourceUrl: text("source_url"),
  createdAt: timestamps.createdAt,
  updatedAt: timestamps.updatedAt,
}, (t) => [
  uniqueIndex("interpellations_term_num_idx").on(t.term, t.num),
  index("interpellations_receipt_date_idx").on(t.receiptDate),
]);

export const politicianInterpellations = pgTable("politician_interpellations", {
  id: id(),
  politicianId: text("politician_id").notNull().references(() => politicians.id, { onDelete: "cascade" }),
  interpellationId: text("interpellation_id").notNull().references(() => interpellations.id, { onDelete: "cascade" }),
}, (t) => [
  uniqueIndex("politician_interpellations_unique_idx").on(t.politicianId, t.interpellationId),
  index("politician_interpellations_politician_idx").on(t.politicianId),
]);

// ---------------------------------------------------------------------------
// Źródła danych (transparentność)
// ---------------------------------------------------------------------------

export const dataSources = pgTable("data_sources", {
  id: id(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  sourceName: text("source_name").notNull(),
  sourceUrl: text("source_url"),
  sourceUpdatedAt: timestamp("source_updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("data_sources_entity_idx").on(t.entityType, t.entityId)]);
