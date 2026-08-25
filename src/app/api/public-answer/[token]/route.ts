import { NextResponse } from "next/server";
import { publishAnswerWithToken } from "@/server/questionDelivery";

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = await req.json().catch(() => null);
  const content = typeof body?.content === "string" ? body.content.trim() : "";

  if (content.length < 10) {
    return NextResponse.json({ error: "Odpowiedź powinna mieć co najmniej 10 znaków." }, { status: 400 });
  }
  if (content.length > 8000) {
    return NextResponse.json({ error: "Odpowiedź jest zbyt długa." }, { status: 400 });
  }

  try {
    const result = await publishAnswerWithToken(token, content);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Nie udało się opublikować odpowiedzi." },
      { status: 400 },
    );
  }
}
