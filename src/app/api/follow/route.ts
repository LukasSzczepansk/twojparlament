import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { toggleFollow } from "@/server/mutations";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Musisz być zalogowany." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const politicianId = typeof body?.politicianId === "string" ? body.politicianId : "";
  if (!politicianId) return NextResponse.json({ error: "Brak polityka." }, { status: 400 });

  const following = await toggleFollow(user.id, politicianId);
  return NextResponse.json({ following });
}
