import { NextResponse } from "next/server";
import { verifyGuestQuestion } from "@/server/guestQuestionSubmission";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token")?.trim() ?? "";
  const destination = new URL("/pytanie/potwierdzone", req.url);

  if (!token) {
    destination.searchParams.set("status", "invalid");
    return NextResponse.redirect(destination, 303);
  }

  try {
    const result = await verifyGuestQuestion(token);
    if (result.state === "verified") {
      destination.searchParams.set("status", "ok");
      destination.searchParams.set("id", result.questionId);
    } else {
      destination.searchParams.set("status", result.state);
    }
  } catch {
    destination.searchParams.set("status", "invalid");
  }

  return NextResponse.redirect(destination, 303);
}
