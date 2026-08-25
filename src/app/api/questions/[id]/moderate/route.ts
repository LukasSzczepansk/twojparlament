import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { moderateQuestion } from "@/server/mutations";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "moderator" && user.role !== "admin")) {
    return NextResponse.json({ error: "Brak uprawnień." }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const action = body?.action as "approved" | "rejected" | "edited" | undefined;
  if (!action || !["approved", "rejected", "edited"].includes(action)) {
    return NextResponse.json({ error: "Nieprawidłowa akcja." }, { status: 400 });
  }

  await moderateQuestion({
    questionId: id,
    moderatorId: user.id,
    action,
    note: typeof body?.note === "string" ? body.note : undefined,
    editedContent: typeof body?.editedContent === "string" ? body.editedContent : undefined,
  });

  return NextResponse.json({ ok: true });
}
