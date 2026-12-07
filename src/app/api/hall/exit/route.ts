import { NextResponse } from "next/server";
import { closeHall, getHall, pinMatches } from "@/lib/hall";
import { clearStudentSession } from "@/lib/student";

/** Supervisor closes exam mode on this computer with their PIN. */
export async function POST(req: Request) {
  const hall = await getHall();
  if (!hall) return NextResponse.json({ ok: true, url: "/app/hall" });
  const b = await req.json().catch(() => ({}));
  if (!pinMatches(hall, String(b.pin || ""))) return NextResponse.json({ error: "Wrong PIN." }, { status: 403 });
  await closeHall();
  await clearStudentSession();
  return NextResponse.json({ ok: true, url: "/app/hall" });
}
