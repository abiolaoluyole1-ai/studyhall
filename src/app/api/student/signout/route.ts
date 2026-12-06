import { NextResponse } from "next/server";
import { clearStudentSession } from "@/lib/student";

export async function POST(request: Request) {
  await clearStudentSession();
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
