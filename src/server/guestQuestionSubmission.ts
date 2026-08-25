import "server-only";

import { createHash, createHmac, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/db";
import {
  pendingQuestionSubmissions,
  politicians,
  questions,
  questionTopics,
  users,
} from "@/db/schema";
import { QUESTION_TOPICS } from "@/lib/constants";
import { buildPublicAuthorName } from "@/lib/utils";
import { buildQuestionVerificationEmail, sendEmailViaResend } from "@/server/email";
import type { AuthorDisplayMode } from "@/types";

const VERIFICATION_TTL_MINUTES = 60;
const EMAIL_LIMIT_PER_HOUR = 3;
const IP_LIMIT_PER_HOUR = 10;

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function ipHash(ip: string | null) {
  if (!ip) return null;
  const secret = process.env.RATE_LIMIT_SECRET || process.env.RESEND_API_KEY || "twojparlament-dev-rate-limit";
  return createHmac("sha256", secret).update(ip).digest("hex");
}

function siteUrl() {
  return (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function normalizeQuestionEmail(value: string) {
  return value.trim().toLowerCase();
}

export function isValidQuestionEmail(value: string) {
  const email = normalizeQuestionEmail(value);
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function startGuestQuestionVerification(input: {
  politicianId: string;
  topicSlug: string;
  content: string;
  displayMode: AuthorDisplayMode;
  authorName: string;
  authorCity?: string | null;
  email: string;
  requestIp?: string | null;
}) {
  const normalizedEmail = normalizeQuestionEmail(input.email);
  const name = input.authorName.trim().replace(/\s+/g, " ");
  const city = input.authorCity?.trim().replace(/\s+/g, " ") || null;
  const content = input.content.trim();
  const requestIpHash = ipHash(input.requestIp ?? null);

  if (!isValidQuestionEmail(normalizedEmail)) throw new Error("Podaj poprawny adres e-mail.");
  if (name.length < 2 || name.length > 100) throw new Error("Podaj swoje imię i nazwisko.");
  if (city && city.length > 100) throw new Error("Nazwa miejscowości jest zbyt długa.");
  if (content.length < 20 || content.length > 1000) throw new Error("Pytanie powinno mieć od 20 do 1000 znaków.");

  const validTopic = QUESTION_TOPICS.some((topic) => topic.slug === input.topicSlug) ? input.topicSlug : "inne";
  const politicianRows = await db
    .select({ id: politicians.id, fullName: politicians.fullName })
    .from(politicians)
    .where(eq(politicians.id, input.politicianId))
    .limit(1);
  const politician = politicianRows[0];
  if (!politician) throw new Error("Nie znaleziono wskazanego posła.");

  // Oczekujące zgłoszenia przechowują prywatny e-mail i treść pytania, więc
  // usuwamy ich techniczne kopie po 7 dniach. Właściwe pytanie pozostaje w `questions`.
  await db.delete(pendingQuestionSubmissions).where(lt(pendingQuestionSubmissions.createdAt, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)));

  const since = new Date(Date.now() - 60 * 60 * 1000);
  const emailCountRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(pendingQuestionSubmissions)
    .where(and(eq(pendingQuestionSubmissions.email, normalizedEmail), gt(pendingQuestionSubmissions.createdAt, since)));
  if ((emailCountRows[0]?.count ?? 0) >= EMAIL_LIMIT_PER_HOUR) {
    throw new Error("Wysłano już kilka linków potwierdzających na ten adres. Spróbuj ponownie za godzinę.");
  }

  if (requestIpHash) {
    const ipCountRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(pendingQuestionSubmissions)
      .where(and(eq(pendingQuestionSubmissions.requestIpHash, requestIpHash), gt(pendingQuestionSubmissions.createdAt, since)));
    if ((ipCountRows[0]?.count ?? 0) >= IP_LIMIT_PER_HOUR) {
      throw new Error("Z tego urządzenia wysłano zbyt wiele próśb o potwierdzenie. Spróbuj ponownie później.");
    }
  }

  const rawToken = randomBytes(32).toString("base64url");
  const id = nanoid();
  const expiresAt = new Date(Date.now() + VERIFICATION_TTL_MINUTES * 60 * 1000);
  const verificationUrl = `${siteUrl()}/api/questions/verify?token=${encodeURIComponent(rawToken)}`;

  await db.insert(pendingQuestionSubmissions).values({
    id,
    politicianId: input.politicianId,
    topicSlug: validTopic,
    content,
    displayMode: input.displayMode,
    authorName: name,
    authorCity: city,
    email: normalizedEmail,
    tokenHash: tokenHash(rawToken),
    requestIpHash,
    expiresAt,
  });

  const message = buildQuestionVerificationEmail({
    recipientEmail: normalizedEmail,
    politicianName: politician.fullName,
    question: content,
    verificationUrl,
    expiresInMinutes: VERIFICATION_TTL_MINUTES,
  });

  const emailConfigured = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  if (!emailConfigured && process.env.NODE_ENV !== "production") {
    return { verificationRequired: true as const, emailSent: false as const, devVerificationUrl: verificationUrl };
  }

  try {
    await sendEmailViaResend({ to: normalizedEmail, ...message });
  } catch (error) {
    await db.delete(pendingQuestionSubmissions).where(eq(pendingQuestionSubmissions.id, id));
    throw error;
  }

  return {
    verificationRequired: true as const,
    emailSent: true as const,
    devVerificationUrl: process.env.NODE_ENV !== "production" ? verificationUrl : undefined,
  };
}

export async function verifyGuestQuestion(rawToken: string) {
  const hash = tokenHash(rawToken);
  const now = new Date();

  return db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(pendingQuestionSubmissions)
      .where(and(eq(pendingQuestionSubmissions.tokenHash, hash), isNull(pendingQuestionSubmissions.verifiedAt)))
      .limit(1);
    const pending = rows[0];

    if (!pending) return { state: "invalid" as const };
    if (pending.expiresAt.getTime() <= now.getTime()) return { state: "expired" as const };

    const claimed = await tx
      .update(pendingQuestionSubmissions)
      .set({ verifiedAt: now })
      .where(and(eq(pendingQuestionSubmissions.id, pending.id), isNull(pendingQuestionSubmissions.verifiedAt)))
      .returning({ id: pendingQuestionSubmissions.id });
    if (!claimed[0]) return { state: "invalid" as const };

    let userRows = await tx
      .select({ id: users.id, name: users.name, city: users.city })
      .from(users)
      .where(eq(users.email, pending.email))
      .limit(1);

    if (!userRows[0]) {
      await tx
        .insert(users)
        .values({
          id: nanoid(),
          email: pending.email,
          name: pending.authorName,
          city: pending.authorCity,
        })
        .onConflictDoNothing({ target: users.email });

      userRows = await tx
        .select({ id: users.id, name: users.name, city: users.city })
        .from(users)
        .where(eq(users.email, pending.email))
        .limit(1);
    }

    const userId = userRows[0]?.id;
    if (!userId) throw new Error("Nie udało się utworzyć autora pytania.");

    const topicRows = await tx
      .select({ id: questionTopics.id })
      .from(questionTopics)
      .where(eq(questionTopics.slug, pending.topicSlug))
      .limit(1);

    const questionId = nanoid();
    await tx.insert(questions).values({
      id: questionId,
      authorId: userId,
      politicianId: pending.politicianId,
      topicId: topicRows[0]?.id ?? null,
      content: pending.content,
      status: "submitted",
      publicAuthorName: buildPublicAuthorName(pending.displayMode, pending.authorName, pending.authorCity),
      authorCity: pending.authorCity,
      displayMode: pending.displayMode,
      submittedAt: now,
    });

    return { state: "verified" as const, questionId };
  });
}
