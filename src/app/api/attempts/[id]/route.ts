import { NextResponse } from "next/server";
import { cleanAnswers, deadlineOf, GRACE_S, loadStudentQuiz } from "@/lib/quizzes/attempt";
import { getStudent } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";

/** Autosave: keeps answers safe if the phone dies or the student switches device. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const student = await getStudent();
  if (!student) return NextResponse.json({ error: "Join your class first." }, { status: 401 });
  const { id } = await ctx.params;
  const db = createAdminClient();
  const { data: attempt } = await db.from("sh_attempts").select("id,quiz_id,student_id,started_at,submitted_at").eq("id", id).maybeSingle();
  if (!attempt || attempt.student_id !== student.id) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (attempt.submitted_at) return NextResponse.json({ error: "Already submitted.", submitted: true }, { status: 409 });
  const quiz = await loadStudentQuiz(attempt.quiz_id, student.id);
  if (!quiz) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const dl = deadlineOf(attempt.started_at, quiz.settings);
  if (dl && Date.now() > dl.getTime() + GRACE_S * 1000) return NextResponse.json({ error: "Time is up.", timeUp: true }, { status: 409 });
  const b = await req.json().catch(() => ({}));
  await db.from("sh_attempts").update({ answers: cleanAnswers(b.answers, quiz.questions), tab_switches: Math.max(0, Math.min(999, Number(b.tabSwitches) || 0)) }).eq("id", id).is("submitted_at", null);
  return NextResponse.json({ ok: true });
}
