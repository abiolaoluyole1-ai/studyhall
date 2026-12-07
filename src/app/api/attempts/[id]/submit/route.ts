import { NextResponse } from "next/server";
import { cleanAnswers, deadlineOf, finalizeAttempt, GRACE_S, loadStudentQuiz } from "@/lib/quizzes/attempt";
import { getStudent } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";

/** Marks the attempt. Answers sent after the deadline (plus a little grace) fall back to the last autosave. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const student = await getStudent();
  if (!student) return NextResponse.json({ error: "Join your class first." }, { status: 401 });
  const { id } = await ctx.params;
  const db = createAdminClient();
  const { data: attempt } = await db.from("sh_attempts").select("*").eq("id", id).maybeSingle();
  if (!attempt || attempt.student_id !== student.id) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (attempt.submitted_at) return NextResponse.json({ ok: true, already: true });
  const quiz = await loadStudentQuiz(attempt.quiz_id, student.id);
  if (!quiz) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const dl = deadlineOf(attempt.started_at, quiz.settings);
  const late = dl && Date.now() > dl.getTime() + GRACE_S * 1000;
  const answers = late ? cleanAnswers(attempt.answers, quiz.questions) : cleanAnswers(b.answers, quiz.questions);
  const g = await finalizeAttempt(attempt, quiz, answers, late ? attempt.tab_switches : Number(b.tabSwitches) || 0);
  return NextResponse.json({ ok: true, score: g.score, max: g.max });
}
