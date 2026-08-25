import "server-only";
import { nanoid } from "nanoid";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  answerRevisions,
  answers,
  follows,
  moderationActions,
  notifications,
  politicians,
  questionTopics,
  questions,
  users,
} from "@/db/schema";
import { buildPublicAuthorName } from "@/lib/utils";
import type { AuthorDisplayMode } from "@/types";

export async function createQuestion(input: {
  authorId: string;
  politicianId: string;
  topicSlug: string;
  content: string;
  displayMode: AuthorDisplayMode;
}) {
  const authorRows = await db.select({ name: users.name, city: users.city }).from(users).where(eq(users.id, input.authorId)).limit(1);
  const author = authorRows[0];
  const topicRows = await db.select({ id: questionTopics.id }).from(questionTopics).where(eq(questionTopics.slug, input.topicSlug)).limit(1);

  const publicAuthorName = buildPublicAuthorName(input.displayMode, author?.name ?? "Obywatel", author?.city);

  const id = nanoid();
  await db.insert(questions).values({
    id,
    authorId: input.authorId,
    politicianId: input.politicianId,
    topicId: topicRows[0]?.id ?? null,
    content: input.content.trim(),
    status: "submitted",
    publicAuthorName,
    authorCity: author?.city ?? null,
    displayMode: input.displayMode,
  });

  return id;
}

export async function moderateQuestion(input: {
  questionId: string;
  moderatorId: string;
  action: "approved" | "rejected" | "edited";
  note?: string;
  editedContent?: string;
}) {
  const now = new Date();

  if (input.action === "approved") {
    // Ważne: zatwierdzenie NIE wysyła e-maila do polityka.
    // Pytanie trafia do osobnej kolejki "Zaakceptowane — do wysłania".
    await db
      .update(questions)
      .set({ status: "approved", approvedAt: now, sentAt: null, updatedAt: now })
      .where(eq(questions.id, input.questionId));
  } else if (input.action === "rejected") {
    await db
      .update(questions)
      .set({ status: "rejected", rejectionReason: input.note ?? null, updatedAt: now })
      .where(eq(questions.id, input.questionId));
  } else if (input.action === "edited" && input.editedContent) {
    await db
      .update(questions)
      .set({ content: input.editedContent, updatedAt: now })
      .where(eq(questions.id, input.questionId));
  }

  await db.insert(moderationActions).values({
    id: nanoid(),
    questionId: input.questionId,
    moderatorId: input.moderatorId,
    action: input.action,
    note: input.note ?? null,
  });
}

export async function publishAnswer(input: { questionId: string; politicianId: string; content: string }) {
  const existing = await db.select().from(answers).where(eq(answers.questionId, input.questionId)).limit(1);
  const now = new Date();

  if (existing[0]) {
    await db.insert(answerRevisions).values({
      id: nanoid(),
      answerId: existing[0].id,
      previousContent: existing[0].content,
    });
    await db
      .update(answers)
      .set({ content: input.content.trim(), editedAt: now })
      .where(eq(answers.id, existing[0].id));
  } else {
    await db.insert(answers).values({
      id: nanoid(),
      questionId: input.questionId,
      politicianId: input.politicianId,
      content: input.content.trim(),
      publishedAt: now,
    });
  }

  const questionRows = await db.select({ authorId: questions.authorId }).from(questions).where(eq(questions.id, input.questionId)).limit(1);

  await db
    .update(questions)
    .set({ status: "answered", answeredAt: now, updatedAt: now })
    .where(eq(questions.id, input.questionId));

  if (questionRows[0]) {
    await db.insert(notifications).values({
      id: nanoid(),
      userId: questionRows[0].authorId,
      type: "question_answered",
      payload: { questionId: input.questionId },
    });
  }
}

export async function toggleFollow(userId: string, politicianId: string) {
  const existing = await db
    .select({ id: follows.id })
    .from(follows)
    .where(and(eq(follows.userId, userId), eq(follows.politicianId, politicianId)))
    .limit(1);

  if (existing[0]) {
    await db.delete(follows).where(eq(follows.id, existing[0].id));
    return false;
  }

  await db.insert(follows).values({ id: nanoid(), userId, politicianId });
  return true;
}

export async function verifyPoliticianEmail(politicianId: string, email: string) {
  const rows = await db.select({ emailPublic: politicians.emailPublic }).from(politicians).where(eq(politicians.id, politicianId)).limit(1);
  const match = rows[0]?.emailPublic?.toLowerCase() === email.trim().toLowerCase();
  if (!match) return false;

  await db
    .update(politicians)
    .set({ verified: true, verifiedAt: new Date() })
    .where(eq(politicians.id, politicianId));
  return true;
}
