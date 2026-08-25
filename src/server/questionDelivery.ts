import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/db";
import {
  politicianAnswerTokens,
  politicians,
  questionDeliveries,
  questions,
} from "@/db/schema";
import { buildQuestionEmail, sendEmailViaResend } from "@/server/email";
import { publishAnswer } from "@/server/mutations";

const TOKEN_TTL_DAYS = 30;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function siteUrl() {
  return (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export async function getQuestionDeliveryPreview(questionId: string) {
  const rows = await db
    .select({
      id: questions.id,
      content: questions.content,
      status: questions.status,
      politicianId: politicians.id,
      politicianName: politicians.fullName,
      politicianEmail: politicians.emailPublic,
    })
    .from(questions)
    .innerJoin(politicians, eq(questions.politicianId, politicians.id))
    .where(eq(questions.id, questionId))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const previewUrl = `${siteUrl()}/odpowiedz/[bezpieczny-token]`;
  const email = row.politicianEmail
    ? buildQuestionEmail({
        recipientEmail: row.politicianEmail,
        politicianName: row.politicianName,
        question: row.content,
        answerUrl: previewUrl,
      })
    : null;

  return { ...row, email };
}

export async function manuallySendQuestionToPolitician(input: {
  questionId: string;
  moderatorId: string;
}) {
  const preview = await getQuestionDeliveryPreview(input.questionId);
  if (!preview) throw new Error("Nie znaleziono pytania.");
  if (preview.status !== "approved") {
    throw new Error("Pytanie musi najpierw zostać zatwierdzone. Nic nie wysłano.");
  }
  if (!preview.politicianEmail) {
    throw new Error("Ten profil nie ma oficjalnego adresu e-mail. Nic nie wysłano.");
  }

  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  const answerUrl = `${siteUrl()}/odpowiedz/${rawToken}`;
  const message = buildQuestionEmail({
    recipientEmail: preview.politicianEmail,
    politicianName: preview.politicianName,
    question: preview.content,
    answerUrl,
  });

  const tokenId = nanoid();
  await db.insert(politicianAnswerTokens).values({
    id: tokenId,
    questionId: preview.id,
    politicianId: preview.politicianId,
    tokenHash,
    expiresAt,
  });

  try {
    const sent = await sendEmailViaResend({
      to: preview.politicianEmail,
      ...message,
    });
    const now = new Date();

    await db.transaction(async (tx) => {
      await tx.insert(questionDeliveries).values({
        id: nanoid(),
        questionId: preview.id,
        politicianId: preview.politicianId,
        recipientEmail: preview.politicianEmail!,
        status: "sent",
        providerMessageId: sent.id,
        sentByModeratorId: input.moderatorId,
        sentAt: now,
      });
      await tx
        .update(questions)
        .set({ status: "sent_to_politician", sentAt: now, updatedAt: now })
        .where(and(eq(questions.id, preview.id), eq(questions.status, "approved")));
    });

    return { ok: true as const, recipient: preview.politicianEmail, providerMessageId: sent.id };
  } catch (error) {
    const messageText = error instanceof Error ? error.message : "Nieznany błąd wysyłki.";
    await db.transaction(async (tx) => {
      await tx.delete(politicianAnswerTokens).where(eq(politicianAnswerTokens.id, tokenId));
      await tx.insert(questionDeliveries).values({
        id: nanoid(),
        questionId: preview.id,
        politicianId: preview.politicianId,
        recipientEmail: preview.politicianEmail!,
        status: "failed",
        errorMessage: messageText,
        sentByModeratorId: input.moderatorId,
      });
    });
    throw new Error(messageText);
  }
}

export async function getPublicAnswerContext(rawToken: string) {
  const tokenHash = hashToken(rawToken);
  const rows = await db
    .select({
      tokenId: politicianAnswerTokens.id,
      expiresAt: politicianAnswerTokens.expiresAt,
      usedAt: politicianAnswerTokens.usedAt,
      questionId: questions.id,
      questionStatus: questions.status,
      questionContent: questions.content,
      publicAuthorName: questions.publicAuthorName,
      submittedAt: questions.submittedAt,
      politicianId: politicians.id,
      politicianName: politicians.fullName,
      politicianPhotoUrl: politicians.photoUrl,
    })
    .from(politicianAnswerTokens)
    .innerJoin(questions, eq(politicianAnswerTokens.questionId, questions.id))
    .innerJoin(politicians, eq(politicianAnswerTokens.politicianId, politicians.id))
    .where(eq(politicianAnswerTokens.tokenHash, tokenHash))
    .orderBy(desc(politicianAnswerTokens.createdAt))
    .limit(1);

  const row = rows[0];
  if (!row) return { state: "invalid" as const };
  if (row.usedAt || row.questionStatus === "answered") return { state: "used" as const, ...row };
  if (row.expiresAt.getTime() <= Date.now()) return { state: "expired" as const, ...row };
  if (row.questionStatus !== "sent_to_politician") return { state: "invalid" as const };
  return { state: "valid" as const, ...row };
}

export async function publishAnswerWithToken(rawToken: string, content: string) {
  const tokenHash = hashToken(rawToken);
  const rows = await db
    .select({
      tokenId: politicianAnswerTokens.id,
      questionId: politicianAnswerTokens.questionId,
      politicianId: politicianAnswerTokens.politicianId,
      expiresAt: politicianAnswerTokens.expiresAt,
      usedAt: politicianAnswerTokens.usedAt,
      questionStatus: questions.status,
    })
    .from(politicianAnswerTokens)
    .innerJoin(questions, eq(politicianAnswerTokens.questionId, questions.id))
    .where(
      and(
        eq(politicianAnswerTokens.tokenHash, tokenHash),
        isNull(politicianAnswerTokens.usedAt),
        gt(politicianAnswerTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row || row.questionStatus !== "sent_to_politician") {
    throw new Error("Link jest nieważny, wygasł albo odpowiedź została już opublikowana.");
  }

  await publishAnswer({
    questionId: row.questionId,
    politicianId: row.politicianId,
    content,
  });
  await db
    .update(politicianAnswerTokens)
    .set({ usedAt: new Date() })
    .where(eq(politicianAnswerTokens.id, row.tokenId));

  return { questionId: row.questionId };
}
