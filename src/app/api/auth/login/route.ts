import { NextResponse } from "next/server";
import { createSessionForUser, findOrCreateUserByEmail } from "@/lib/auth";

// Uwaga: w tym środowisku demo logowanie e-mailem działa jak "magic link"
// bez wysyłki wiadomości — sesja jest tworzona od razu po weryfikacji adresu.
// W produkcji ten endpoint wysyłałby e-mail z jednorazowym linkiem (Resend).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Podaj poprawny adres e-mail." }, { status: 400 });
  }

  const userId = await findOrCreateUserByEmail(email, name || undefined);
  await createSessionForUser(userId);

  return NextResponse.json({ ok: true });
}
