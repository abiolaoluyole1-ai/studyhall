import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { loadTeacherQuiz } from "@/lib/quizzes/load";
import { createAdminClient } from "@/lib/supabase/admin";

/** Teacher lets one student start again (e.g. their phone died). Their old attempt is removed. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const quiz = await loadTeacherQuiz((await ctx.params).id, t.workspace.id);
  if (!quiz) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  if (t.isDemo) return NextResponse.json({ error: "The demo account can't reset attempts." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const db = createAdminClient();
  const { data, error } = await db.from("sh_attempts").delete().eq("quiz_id", quiz.id).eq("student_id", String(b.studentId || "")).select("id");
  if (error || !data?.length) return NextResponse.json({ error: "Nothing to reset." }, { status: 404 });
  await db.from("sh_events").insert({ type: "attempt_reset", meta: { quiz: quiz.id, student: b.studentId, by: t.id } });
  return NextResponse.json({ ok: true });
}
