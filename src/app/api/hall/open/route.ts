import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { openHall } from "@/lib/hall";
import { loadTeacherQuiz } from "@/lib/quizzes/load";
import { clearStudentSession } from "@/lib/student";

/** Supervisor turns this computer into an exam station for one live exam. */
export async function POST(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const quiz = await loadTeacherQuiz(String(b.quizId || ""), t.workspace.id);
  if (!quiz) return NextResponse.json({ error: "Exam not found." }, { status: 404 });
  if (quiz.status !== "published") return NextResponse.json({ error: "Publish this exam first." }, { status: 400 });
  const pin = String(b.pin || "");
  if (!/^\d{4}$/.test(pin)) return NextResponse.json({ error: "Choose a 4-digit supervisor PIN." }, { status: 400 });
  await clearStudentSession();
  await openHall(quiz.id, pin);
  return NextResponse.json({ ok: true, url: `/hall/${quiz.id}` });
}
