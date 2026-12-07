import { NextResponse } from "next/server";
import { setStudentSession } from "@/lib/student";

const DEMO_STUDENT = "d3e70000-0000-4000-8000-0000000000e1";

/** One tap: explore Studyhall as the demo school's sample student. */
export async function POST(req: Request) {
  await setStudentSession(DEMO_STUDENT);
  return NextResponse.redirect(new URL("/me", req.url), 303);
}
