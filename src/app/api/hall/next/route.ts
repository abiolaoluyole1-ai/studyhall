import { NextResponse } from "next/server";
import { getHall } from "@/lib/hall";
import { clearStudentSession } from "@/lib/student";

/** After a student submits: sign them out so the next student can log in. */
export async function POST(req: Request) {
  const hall = await getHall();
  await clearStudentSession();
  return NextResponse.redirect(new URL(hall ? `/hall/${hall.quizId}` : "/", req.url), 303);
}
