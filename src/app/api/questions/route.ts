import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createQuestion } from "@/server/mutations";
import {
  isValidQuestionEmail,
  startGuestQuestionVerification,
} from "@/server/guestQuestionSubmission";
import { QUESTION_TOPICS } from "@/lib/constants";
import type { AuthorDisplayMode } from "@/types";

function getRequestIp(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip")?.trim() || null;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  const body = await req.json().catch(() => null);
  const politicianId = typeof body?.politicianId === "string" ? body.politicianId : "";
  const topicSlug = typeof body?.topicSlug === "string" ? body.topicSlug : "inne";
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  const displayMode: AuthorDisplayMode = ["full_name", "first_name_initial", "anonymous"].includes(body?.displayMode)
    ? body.displayMode
    : "first_name_initial";

  if (!politicianId) return NextResponse.json({ error: "Brak wskazanego polityka." }, { status: 400 });
  if (content.length < 20) return NextResponse.json({ error: "Pytanie jest zbyt krótkie." }, { status: 400 });
  if (content.length > 1000) return NextResponse.json({ error: "Pytanie przekracza dozwoloną długość." }, { status: 400 });

  const validTopic = QUESTION_TOPICS.some((topic) => topic.slug === topicSlug) ? topicSlug : "inne";

  // Zalogowana osoba ma już potwierdzoną tożsamość w ramach sesji i może
  // przekazać pytanie prosto do moderacji.
  if (user) {
    const id = await createQuestion({
      authorId: user.id,
      politicianId,
      topicSlug: validTopic,
      content,
      displayMode,
    });
    return NextResponse.json({ ok: true, mode: "submitted", id });
  }

  // Konto nie jest wymagane. Dla gościa potrzebujemy wyłącznie prywatnego
  // e-maila do jednorazowego potwierdzenia oraz danych do wybranego podpisu.
  const guestEmail = typeof body?.guestEmail === "string" ? body.guestEmail.trim() : "";
  const guestName = typeof body?.guestName === "string" ? body.guestName.trim() : "";
  const guestCity = typeof body?.guestCity === "string" ? body.guestCity.trim() : "";

  if (!isValidQuestionEmail(guestEmail)) {
    return NextResponse.json({ error: "Podaj poprawny adres e-mail do potwierdzenia pytania." }, { status: 400 });
  }
  if (guestName.length < 2) {
    return NextResponse.json({ error: "Podaj swoje imię i nazwisko." }, { status: 400 });
  }

  try {
    const result = await startGuestQuestionVerification({
      politicianId,
      topicSlug: validTopic,
      content,
      displayMode,
      authorName: guestName,
      authorCity: guestCity || null,
      email: guestEmail,
      requestIp: getRequestIp(req),
    });

    return NextResponse.json({
      ok: true,
      mode: "verification_required",
      email: guestEmail.toLowerCase(),
      emailSent: result.emailSent,
      devVerificationUrl: result.devVerificationUrl,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Nie udało się wysłać linku potwierdzającego.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
