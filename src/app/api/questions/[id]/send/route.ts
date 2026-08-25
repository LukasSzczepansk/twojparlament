import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { manuallySendQuestionToPolitician } from "@/server/questionDelivery";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "moderator" && user.role !== "admin")) {
    return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });
  }

  const { id } = await params;
  try {
    const result = await manuallySendQuestionToPolitician({ questionId: id, moderatorId: user.id });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Nie udało się wysłać wiadomości." },
      { status: 400 },
    );
  }
}
