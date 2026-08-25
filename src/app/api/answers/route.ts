import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { questions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getPoliticianForUser } from "@/server/queries";
import { publishAnswer } from "@/server/mutations";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "politician") {
    return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });
  }

  const politician = await getPoliticianForUser(user.id);
  if (!politician) {
    return NextResponse.json({ error: "Konto nie jest powiązane z żadnym profilem." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const questionId = typeof body?.questionId === "string" ? body.questionId : "";
  const content = typeof body?.content === "string" ? body.content.trim() : "";

  if (!questionId || content.length < 5) {
    return NextResponse.json({ error: "Treść odpowiedzi jest zbyt krótka." }, { status: 400 });
  }

  const rows = await db.select({ politicianId: questions.politicianId }).from(questions).where(eq(questions.id, questionId)).limit(1);
  if (!rows[0] || rows[0].politicianId !== politician.politicianId) {
    return NextResponse.json({ error: "To pytanie nie jest skierowane do Twojego profilu." }, { status: 403 });
  }

  await publishAnswer({ questionId, politicianId: politician.politicianId, content });

  return NextResponse.json({ ok: true });
}
