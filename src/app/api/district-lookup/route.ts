import { NextResponse } from "next/server";
import { findDistrictsByQuery } from "@/server/queries";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ districts: [] });

  const districts = await findDistrictsByQuery(q);
  return NextResponse.json({ districts });
}
